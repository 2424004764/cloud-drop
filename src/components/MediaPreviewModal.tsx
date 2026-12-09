import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2, StickyNote } from "lucide-react";
import type { CloudFile } from "../lib/types";
import { downloadUrl, previewUrl } from "../lib/api";
import { formatBytes, formatFullTime } from "../lib/format";
import { extOf, kindIconFor, kindOf } from "../lib/kind";
import { Modal, ModalHeader } from "./ui/Modal";
import { cn } from "../lib/cn";

interface MediaPreviewModalProps {
  file: CloudFile | null;
  onClose: () => void;
  onEditNote: (file: CloudFile) => void;
}

/** 图片 / PDF / 音视频在线预览，以及其他不支持在线预览文件的详情下载弹窗 */
export function MediaPreviewModal({ file, onClose, onEditNote }: MediaPreviewModalProps) {
  const [pdfLoading, setPdfLoading] = useState(true);

  useEffect(() => {
    setPdfLoading(true);
  }, [file?.key]);

  if (!file) return null;
  const kind = kindOf(file.filename);
  const ext = extOf(file.filename);
  const isPdf = ext === "pdf";
  const isImage = kind === "image";
  const isVideo = kind === "video";
  const isAudio = kind === "audio";
  const inlineUrl = previewUrl(file.key);
  const meta = kindIconFor(file.filename);
  const Icon = meta.icon;

  const modeLabel = isPdf
    ? " · PDF 预览"
    : isVideo
      ? " · 视频播放"
      : isAudio
        ? " · 音频播放"
        : !isImage
          ? ` · ${meta.label}`
          : "";

  return (
    <Modal
      open
      onClose={onClose}
      className={isPdf ? "max-w-5xl" : isImage || isVideo ? "max-w-4xl" : "max-w-lg"}
    >
      <ModalHeader
        title={file.filename}
        subtitle={`${formatBytes(file.size)} · ${formatFullTime(file.uploadedAt)}${modeLabel}`}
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
        {isPdf && (
          <a
            href={inlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="新标签页打开"
            title="新标签页打开"
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline">新标签页</span>
          </a>
        )}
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

      <div
        className={cn(
          "relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-muted/30",
          isPdf ? "p-2 sm:p-3" : "p-4 sm:p-6",
        )}
      >
        {isPdf ? (
          <>
            {pdfLoading && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>正在加载 PDF…</span>
              </div>
            )}
            <iframe
              key={file.key}
              src={inlineUrl}
              title={file.filename}
              onLoad={() => setPdfLoading(false)}
              className="h-[78vh] w-full rounded-lg border border-border bg-white"
            />
          </>
        ) : isImage ? (
          <img
            src={inlineUrl}
            alt={file.filename}
            className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-lg"
          />
        ) : isVideo ? (
          <video
            key={file.key}
            src={inlineUrl}
            controls
            playsInline
            className="max-h-[70vh] w-full rounded-lg bg-black shadow-lg"
          />
        ) : isAudio ? (
          <div className="flex w-full flex-col items-center gap-4 py-6">
            <span className={cn("flex h-16 w-16 items-center justify-center rounded-2xl", meta.tile)}>
              <Icon className="h-8 w-8" />
            </span>
            <audio key={file.key} src={inlineUrl} controls className="w-full max-w-md" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <span className={cn("flex h-16 w-16 items-center justify-center rounded-2xl", meta.tile)}>
              <Icon className="h-8 w-8" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">暂不支持在线预览此格式</p>
              <p className="text-xs text-muted-foreground">
                {ext ? `.${ext.toUpperCase()} 文件` : "二进制文件"} · {formatBytes(file.size)}，请下载到本地查看
              </p>
            </div>
            <a
              href={downloadUrl(file.key)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <Download className="h-4 w-4" />
              下载文件
            </a>
          </div>
        )}
      </div>
    </Modal>
  );
}
