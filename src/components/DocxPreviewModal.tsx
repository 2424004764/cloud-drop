import { useEffect, useRef, useState } from "react";
import { Download, FileText, Loader2, StickyNote } from "lucide-react";
import type { CloudFile } from "../lib/types";
import { api, downloadUrl } from "../lib/api";
import { formatBytes, formatFullTime } from "../lib/format";
import { extOf } from "../lib/kind";
import { Modal, ModalHeader } from "./ui/Modal";
import { cn } from "../lib/cn";

const DOCX_MAX_BYTES = 25 * 1024 * 1024;

interface DocxPreviewModalProps {
  file: CloudFile | null;
  onClose: () => void;
  onEditNote: (file: CloudFile) => void;
}

/** 检测是否为 ZIP/OOXML 文件头（PK\x03\x04） */
function isZipBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const bytes = new Uint8Array(buffer, 0, 4);
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

/** Word（.docx）在线预览；旧版二进制 .doc 给出清晰下载引导 */
export function DocxPreviewModal({ file, onClose, onEditNote }: DocxPreviewModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const styleRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fileKey = file?.key ?? null;
  const fileSize = file?.size ?? 0;
  const fileExt = file ? extOf(file.filename) : "";

  useEffect(() => {
    if (!fileKey) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    if (containerRef.current) containerRef.current.innerHTML = "";
    if (styleRef.current) styleRef.current.innerHTML = "";

    if (fileSize > DOCX_MAX_BYTES) {
      setLoading(false);
      setError(`文档较大（${formatBytes(fileSize)}），超过 25MB 在线预览上限，请下载后查看`);
      return;
    }

    void (async () => {
      try {
        const buffer = await api.fetchArrayBuffer(fileKey);
        if (cancelled) return;

        if (!isZipBuffer(buffer)) {
          setError(
            fileExt === "doc"
              ? "旧版 .doc 二进制格式暂不支持浏览器直接排版预览，请下载后用 Word / WPS 打开（.docx 格式支持在线预览）"
              : "该文档不是有效的 .docx 格式，请下载后使用 Word / WPS 打开",
          );
          return;
        }

        const { renderAsync } = await import("docx-preview");
        if (cancelled || !containerRef.current) return;

        await renderAsync(buffer, containerRef.current, styleRef.current ?? undefined, {
          className: "clouddrop-docx",
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: true,
          breakPages: true,
          useBase64URL: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Word 文档解析失败，请下载后查看");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fileKey, fileSize, fileExt]);

  if (!file) return null;

  return (
    <Modal open onClose={onClose} className="max-w-5xl">
      <ModalHeader
        title={
          <span className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-blue-500" />
            <span className="truncate">{file.filename}</span>
          </span>
        }
        subtitle={`${formatBytes(file.size)} · ${formatFullTime(file.uploadedAt)} · Word 预览`}
        onClose={onClose}
      >
        <button
          type="button"
          onClick={() => onEditNote(file)}
          aria-label={file.note ? "编辑备注" : "设置备注"}
          title={file.note ? "编辑备注" : "设置备注"}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors hover:bg-muted/70",
            file.note
              ? "text-amber-600 hover:text-amber-500 dark:text-amber-400"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <StickyNote className="h-4 w-4" />
          <span className="hidden sm:inline">{file.note ? "备注" : "加备注"}</span>
        </button>
        <a
          href={downloadUrl(file.key)}
          aria-label="下载"
          title="下载"
          className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
        >
          <Download className="h-4 w-4" />
          <span className="hidden sm:inline">下载</span>
        </a>
      </ModalHeader>

      {file.note && (
        <button
          type="button"
          onClick={() => onEditNote(file)}
          title="点击编辑备注"
          className="flex items-start gap-2 border-b border-border bg-amber-500/[0.06] px-5 py-2 text-left text-xs leading-relaxed text-amber-800 transition hover:bg-amber-500/10 dark:text-amber-300"
        >
          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-pre-wrap break-words">{file.note}</span>
        </button>
      )}

      <div className="relative min-h-0 flex-1 overflow-auto bg-muted/40">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-muted/40 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>正在解析 Word 文档…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FileText className="h-8 w-8" />
            </span>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{error}</p>
            <a
              href={downloadUrl(file.key)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <Download className="h-4 w-4" />
              下载原文件
            </a>
          </div>
        )}

        <div ref={styleRef} aria-hidden />
        <div
          ref={containerRef}
          className={cn(
            "min-h-[68vh] w-full overflow-x-auto",
            error && "hidden",
            loading && "opacity-0",
          )}
        />
      </div>
    </Modal>
  );
}
