import React, { useState } from 'react';
import { AlertTriangle, MoveRight, ShieldAlert, Trash2, Usb, X } from 'lucide-react';
import type { DeleteMode } from '../../types/ipc';
import { formatBytes } from '../../utils/sortAndFormat';

interface ConfirmActionModalProps {
  actionType: 'move' | 'delete';
  deleteMode?: DeleteMode;
  targetPaths: string[];
  totalBytes: number;
  destDir?: string;
  hasExternalPaths: boolean;
  blockedPaths: { path: string; reason: string }[];
  fullWipeoutGroupCount?: number;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  actionType,
  deleteMode = 'trash',
  targetPaths,
  totalBytes,
  destDir,
  hasExternalPaths,
  blockedPaths,
  fullWipeoutGroupCount = 0,
  onConfirm,
  onClose
}) => {
  const [ackPermanent, setAckPermanent] = useState(false);
  const [ackWipeout, setAckWipeout] = useState(false);

  const isPermanent = actionType === 'delete' && deleteMode === 'permanent';
  const hasBlocked = blockedPaths.length > 0;
  const hasWipeoutRisk = actionType === 'delete' && fullWipeoutGroupCount > 0;
  const canConfirm = !hasBlocked && (!isPermanent || ackPermanent) && (!hasWipeoutRisk || ackWipeout);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            {actionType === 'move' ? (
              <MoveRight className="h-4 w-4 text-sky-400" />
            ) : (
              <Trash2 className="h-4 w-4 text-rose-400" />
            )}
            <span>
              {actionType === 'move'
                ? '確認移動檔案／資料夾'
                : isPermanent
                  ? '確認永久刪除（無法復原）'
                  : '確認移至系統垃圾桶／資源回收筒'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div>
              <div className="text-slate-400">受影響項目數</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-100">{targetPaths.length} 項</div>
            </div>
            <div>
              <div className="text-slate-400">預估總容量</div>
              <div className="mt-0.5 text-sm font-semibold text-emerald-400">{formatBytes(totalBytes)}</div>
            </div>
          </div>

          {actionType === 'move' && destDir && (
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
              <div className="text-slate-400">目標路徑</div>
              <div className="mt-1 break-all font-mono text-[11px] text-sky-300">{destDir}</div>
            </div>
          )}

          {hasExternalPaths && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-800/70 bg-amber-950/40 p-3 text-amber-200">
              <Usb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="leading-relaxed">
                <strong>偵測到外接硬碟或記憶卡路徑：</strong>
                部分外接儲存裝置（如 FAT32/exFAT 記憶卡）可能不支援系統垃圾桶；若不支援，系統將跳過並提示，絕不會靜默永久抹除。
              </div>
            </div>
          )}

          {hasBlocked && (
            <div className="rounded-lg border border-rose-800 bg-rose-950/50 p-3 text-rose-200">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                <span>安全防護攔截：包含受保護的系統或根目錄</span>
              </div>
              <ul className="space-y-1 text-[11px]">
                {blockedPaths.map((b) => (
                  <li key={b.path} className="font-mono">
                    • {b.path}（{b.reason}）
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="mb-1 text-[11px] text-slate-400">項目預覽：</div>
            <ul className="space-y-0.5 font-mono text-[10px] text-slate-300">
              {targetPaths.slice(0, 20).map((p) => (
                <li key={p} className="truncate">
                  {p}
                </li>
              ))}
              {targetPaths.length > 20 && (
                <li className="text-slate-500">…及其他 {targetPaths.length - 20} 項</li>
              )}
            </ul>
          </div>

          {hasWipeoutRisk && !hasBlocked && (
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-rose-800/70 bg-rose-950/30 p-3 text-rose-200">
              <input
                type="checkbox"
                checked={ackWipeout}
                onChange={(e) => setAckWipeout(e.target.checked)}
                className="mt-0.5 accent-rose-500"
              />
              <span>
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-rose-400" />
                <strong>至少保留一份防呆提醒：</strong>有 {fullWipeoutGroupCount} 個重複群組已勾選「全部項目」，我確認要刪除該群組的所有複本。
              </span>
            </label>
          )}

          {isPermanent && !hasBlocked && (
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-rose-800/70 bg-rose-950/30 p-3 text-rose-200">
              <input
                type="checkbox"
                checked={ackPermanent}
                onChange={(e) => setAckPermanent(e.target.checked)}
                className="mt-0.5 accent-rose-500"
              />
              <span>
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-rose-400" />
                我了解永久刪除將直接從裝置抹除檔案且無法從垃圾桶復原。
              </span>
            </label>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={onConfirm}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-40 ${
              actionType === 'move' ? 'bg-sky-600 hover:bg-sky-500' : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            {actionType === 'move' ? '確認移動' : isPermanent ? '確認永久刪除' : '確認移至垃圾桶'}
          </button>
        </div>
      </div>
    </div>
  );
};
