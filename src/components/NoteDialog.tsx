import { useEffect, useState } from "react";
import { StickyNote, Trash2 } from "lucide-react";
import type { CloudFile } from "../lib/types";
import { Modal, ModalHeader } from "./ui/Modal";
import { Button } from "./ui/Button";
import { cn } from "../lib/cn";

const MAX_NOTE_LEN = 500;

interface NoteDialogProps {
  file: CloudFile | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (file: CloudFile, note: string) => void;
}

export function NoteDialog({ file, submitting, onClose, onSubmit }: NoteDialogProps) {
  const [note, setNote] = useState("");

  useEffect(() => {
    if (file) setNote(file.note ?? "");
  }, [file]);

  if (!file) return null;

  const trimmed = note.trim();
  const hasExisting = Boolean(file.note);
  const unchanged = trimmed === (file.note ?? "").trim();

  return (
    <Modal open onClose={onClose} className="max-w-md" dismissable={!submitting}>
      <ModalHeader
        title={
          <span className="flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-primary" />
            {hasExisting ? "编辑备注" : "设置备注"}
          </span>
        }
        subtitle={file.filename}
        onClose={onClose}
      />

      <div className="space-y-3.5 px-5 py-4">
        <div className="relative">
          <textarea
            value={note}
            autoFocus
            rows={4}
            maxLength={MAX_NOTE_LEN}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !submitting) {
                event.preventDefault();
                onSubmit(file, trimmed);
              }
            }}
            placeholder="输入文件备注（例如用途、项目、付款批次等，支持关键词搜索）…"
            className={cn(
              "w-full resize-none rounded-xl border border-input bg-background/60 px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/60",
              "focus-visible:border-ring/60 focus-visible:ring-2 focus-visible:ring-ring/30",
            )}
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground/80">
            <span>Ctrl + Enter 快速保存</span>
            <span className="tabular-nums">
              {note.length} / {MAX_NOTE_LEN}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {hasExisting ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={submitting}
              onClick={() => onSubmit(file, "")}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空备注
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              取消
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              disabled={unchanged}
              onClick={() => onSubmit(file, trimmed)}
            >
              保存
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
