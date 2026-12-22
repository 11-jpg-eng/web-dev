'use client';

import { useEffect, useState } from 'react';
import BeadPattern from '@/components/BeadPattern';
import { TEMPLATES, TEMPLATE_PALETTE } from '@/lib/templates';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: '第一步：先看懂图纸',
    lead: '一个小格就是一颗拼豆，图纸上的数字和色号是它的“地址”。',
    points: [
      '横向用 A、B、C… 标记列，纵向用 1、2、3… 标记行。',
      '每种颜色都有对应色号，去豆袋里找同样色号的豆子。',
      '先看整体形状，再按颜色一块一块拼，会更快。',
    ],
  },
  {
    title: '第二步：在编辑器里改图',
    lead: '选中的画会自动变成图纸，你可以先简单修一修再动手。',
    points: [
      '画笔：点一下格子，放上一颗当前选中的颜色。',
      '填充：一次把连成一片的同色区域换成新颜色。',
      '吸色 / 橡皮：取已有颜色，或擦掉放错的地方。',
      '不确定时点“撤销”，可以一步步退回来。',
    ],
  },
  {
    title: '第三步：照着图纸拼豆',
    lead: '按颜色分批拿豆，按坐标一行一行放，不容易乱。',
    points: [
      '先用颜色面板高亮当前颜色，图纸上同色格会亮起来。',
      '从左上角开始，拼完一行就对照图纸检查一次。',
      '进入“制作模式”后，每放对一颗都可以打勾记录进度。',
    ],
  },
  {
    title: '第四步：熨烫和导出',
    lead: '拼好后用熨斗定型，也可以把图纸保存下来随时看。',
    points: [
      '拼完整后铺上熨烫纸，用熨斗轻轻来回熨平。',
      '点“导出”可以保存 PNG 图纸、坐标清单和色号用量表。',
      '还没拼完也没关系，项目会自动保存在本机。',
    ],
  },
];

export default function TutorialModal({ open, onClose }: TutorialModalProps) {
  const [step, setStep] = useState(0);
  const example = TEMPLATES[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = STEPS[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2d3436]/45 p-4" onMouseDown={onClose}>
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-auto rounded-2xl bg-white shadow-2xl"
        onMouseDown={event => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <div className="text-xs font-semibold tracking-widest text-[var(--primary)]">新手教程</div>
            <h2 className="mt-1 text-xl font-bold text-[var(--foreground)]">{current.title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭教程"
            className="text-2xl leading-none text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-sm text-[var(--muted-foreground)] mb-4">{current.lead}</p>

          {step === 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-6 rounded-xl bg-[#fdf6f0] p-5 mb-5">
              <div className="text-center">
                <BeadPattern grid={example.grid} palette={TEMPLATE_PALETTE} cellSize={12} activeCell={{ row: 3, col: 4 }} />
                <div className="mt-2 text-xs text-[var(--muted-foreground)]">示例：爱心</div>
              </div>
              <div className="text-sm text-[var(--foreground)] space-y-2">
                <div><span className="font-semibold text-[var(--primary)]">色号 R</span> → 拿红色豆子</div>
                <div><span className="font-semibold text-[var(--primary)]">格位 C5</span> → 放在第 C 列、第 5 行</div>
                <div className="text-[var(--muted-foreground)]">闪动的小格，就是下一步要放豆的位置。</div>
              </div>
            </div>
          ) : null}

          <ul className="space-y-2.5">
            {current.points.map((point, index) => (
              <li key={point} className="flex gap-3 text-sm text-[var(--foreground)]">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#ffe8e2] text-[var(--primary)] text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="leading-6">{point}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex gap-1.5">
              {STEPS.map((_, index) => (
                <button
                  key={index}
                  aria-label={`查看第 ${index + 1} 步`}
                  onClick={() => setStep(index)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${index === step ? 'bg-[var(--primary)] w-6' : 'bg-[var(--muted)]'}`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm text-[var(--muted-foreground)] hover:bg-[#faf7f3]"
                >
                  上一步
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  onClick={() => setStep(step + 1)}
                  className="px-5 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)]"
                >
                  下一步
                </button>
              ) : (
                <button
                  onClick={onClose}
                  className="px-5 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)]"
                >
                  我知道了，开始拼
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
