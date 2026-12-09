// 页面内部拖拽（移动文件/文件夹）的数据交换协议
// 注意：
// 1. 全局上传拖拽由 types 中的 "Files" 触发，内部拖拽只携带自定义 MIME，互不干扰。
// 2. 按 HTML5 DnD 规范，dragenter/dragover 期间 dataTransfer.getData() 受安全保护始终返回空串，
//    因此同时在模块内存中缓存当前拖拽负载，供 dragover 实时校验目标合法性，并在 drop/dragend 时清理。

import type { DragEvent } from "react";

export const DND_MIME = "application/x-clouddrop-items";

export interface DragPayload {
  keys: string[];
  folderIds: string[];
}

let activePayload: DragPayload | null = null;
let dragEndListenerBound = false;

function bindGlobalDragEnd(): void {
  if (dragEndListenerBound || typeof window === "undefined") return;
  dragEndListenerBound = true;
  window.addEventListener("dragend", () => {
    activePayload = null;
  });
}

export function setDragPayload(event: DragEvent, payload: DragPayload): void {
  bindGlobalDragEnd();
  activePayload = payload;
  try {
    event.dataTransfer.setData(DND_MIME, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
  event.dataTransfer.effectAllowed = "move";
}

export function clearDragPayload(): void {
  activePayload = null;
}

export function hasDragPayload(event: DragEvent): boolean {
  const types = Array.from(event.dataTransfer.types ?? []);
  if (types.includes(DND_MIME)) return true;
  return activePayload !== null && !types.includes("Files");
}

export function getDragPayload(event: DragEvent): DragPayload | null {
  try {
    const raw = event.dataTransfer.getData(DND_MIME);
    if (raw) {
      const parsed = JSON.parse(raw) as DragPayload;
      if (
        Array.isArray(parsed.keys) &&
        Array.isArray(parsed.folderIds) &&
        (parsed.keys.length > 0 || parsed.folderIds.length > 0)
      ) {
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  if (hasDragPayload(event)) return activePayload;
  return null;
}
