import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import type { CloudFile } from "../lib/types";
import { downloadUrl, previewUrl } from "../lib/api";
import { formatBytes, formatFullTime } from "../lib/format";
import { extOf } from "../lib/kind";
import { Modal, ModalHeader } from "./ui/Modal";
import { cn } from "../lib/cn";

interface MediaPreviewModalProps {
  file: CloudFile | null;
  onClose: () => void;
}

/** 图片 / PDF 在线预览 */
export function MediaPreviewModal({ file, onClose }: MediaPreviewModalProps) {
  const [pdfLoading, setPdfLoading] = useState(true);

  useEffect(() => {
    setPdfLoading(true);
  }, [file?.key]);

  if (!file) return null;
  const isPdf = extOf(file.filename) === "pdf";
  const inlineUrl = previewUrl(file.key);

  return (
    <Modal open onClose={onClose} className={isPdf ? "max-w-5xl" : "max-w-4xl"}>
      <ModalHeader
        title={file.filename}
        subtitle={`${formatBytes(file.size)} · ${formatFullTime(file.uploadedAt)}${isPdf ? " · PDF 预览" : ""}`}
        onClose={onClose}
      >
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

      <div
        className={cn(
          "relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-muted/30",
          isPdf ? "p-2 sm:p-3" : "p-4",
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
        ) : (
          <img
            src={inlineUrl}
            alt={file.filename}
            className={cn("max-h-[70vh] max-w-full rounded-lg object-contain shadow-lg")}
          />
        )}
      </div>
    </Modal>
  );
}
