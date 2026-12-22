'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BeadPattern from '@/components/BeadPattern';
import TutorialModal from '@/components/TutorialModal';
import { MARD_PALETTE, findClosestPaletteColor } from '@/lib/palette';
import {
  BeadTemplate,
  TEMPLATES,
  TEMPLATE_PALETTE,
  filterTemplates,
  getTemplateHex,
} from '@/lib/templates';

type Step = 'intro' | 'search';

export default function GuidedCreator() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('intro');
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const example = TEMPLATES[0];
  const filtered = useMemo(() => filterTemplates(query), [query]);
  const selected = TEMPLATES.find(item => item.id === selectedId) || null;
  const popular = TEMPLATES.slice(0, 5);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const handleSelect = (template: BeadTemplate) => {
    setSelectedId(template.id);
    setQuery(template.name);
    setDropdownOpen(false);
    setError(null);
  };

  const handleStart = async () => {
    if (!selected || creating) return;
    setCreating(true);
    setError(null);

    try {
      const rows = selected.grid.length;
      const cols = selected.grid[0].length;

      const canvas = document.createElement('canvas');
      canvas.width = cols;
      canvas.height = rows;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('当前浏览器不支持画布');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cols, rows);
      selected.grid.forEach((line, row) => {
        line.split('').forEach((char, col) => {
          const color = getTemplateHex(char);
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(col, row, 1, 1);
          }
        });
      });

      const blob = await (await fetch(canvas.toDataURL('image/png'))).blob();
      const file = new File([blob], `${selected.id}.png`, { type: 'image/png' });

      const formData = new FormData();
      formData.append('image', file);
      formData.append('name', `${selected.name} · 我的拼豆`);
      formData.append('rows', String(rows));
      formData.append('cols', String(cols));
      formData.append('board_type', '29x29');
      formData.append('color_limit', '16');
      formData.append('dither_enabled', '0');

      const projectRes = await fetch('/api/projects', { method: 'POST', body: formData });
      if (!projectRes.ok) throw new Error('创建项目失败');
      const { id } = await projectRes.json();

      const cells = selected.grid.flatMap((line, row) =>
        line.split('').flatMap((char, col) => {
          const hex = getTemplateHex(char);
          if (!hex) return [];
          const closest = findClosestPaletteColor(hex, MARD_PALETTE);
          return [{
            row,
            col,
            hex: closest?.hex || hex,
            color_no: closest?.color_no || '',
          }];
        })
      );

      const cellsRes = await fetch(`/api/projects/${id}/cells`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cells }),
      });
      if (!cellsRes.ok) throw new Error('保存图纸失败');

      router.push(`/editor/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成图纸失败，请重试');
      setCreating(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-white/80 shadow-[0_10px_40px_rgba(45,52,54,0.06)] overflow-visible">
      <div className="flex items-center gap-3 border-b border-[var(--border)] px-6 py-4">
        <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${step === 'intro' ? 'bg-[var(--primary)] text-white' : 'bg-[#f1ece6] text-[var(--muted-foreground)]'}`}>
          <span className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">1</span>
          先看示例
        </span>
        <span className="h-px w-6 bg-[var(--border)]" />
        <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${step === 'search' ? 'bg-[var(--primary)] text-white' : 'bg-[#f1ece6] text-[var(--muted-foreground)]'}`}>
          <span className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">2</span>
          选画开拼
        </span>
        <button
          onClick={() => setTutorialOpen(true)}
          className="ml-auto text-xs text-[var(--muted-foreground)] underline underline-offset-4 hover:text-[var(--primary)]"
        >
          不会拼？看完整教程
        </button>
      </div>

      {step === 'intro' ? (
        <div className="px-6 py-8 grid md:grid-cols-[auto_1fr] gap-8 items-center">
          <div className="text-center">
            <BeadPattern grid={example.grid} palette={TEMPLATE_PALETTE} cellSize={14} activeCell={{ row: 3, col: 4 }} />
            <div className="mt-3 text-xs text-[var(--muted-foreground)]">示例图案：爱心（16 × 16 颗）</div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">先花一分钟，看看拼豆是怎么拼的</h2>
            <p className="text-sm text-[var(--muted-foreground)] mb-5">
              右边每个小方格就是一颗豆。按图纸上的颜色和位置，一颗一颗放到豆板上，最后熨烫定型就好啦。
            </p>
            <div className="space-y-3">
              {[
                { title: '认颜色和坐标', text: '一种颜色对应一个色号，格子的位置用“列字母 + 行数字”表示。' },
                { title: '照图放豆', text: '从左上角开始，按色号拿豆、按坐标放到钉子上，拼一排检查一排。' },
                { title: '熨烫成型', text: '拼好后盖上熨烫纸，用熨斗轻轻熨平，豆子就会粘在一起。' },
              ].map((item, index) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#ffe8e2] text-[var(--primary)] text-sm font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[var(--foreground)]">{item.title}</div>
                    <div className="text-sm text-[var(--muted-foreground)]">{item.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => setStep('search')}
                className="px-6 py-2.5 rounded-lg bg-[var(--primary)] text-white text-sm font-semibold hover:bg-[var(--primary-hover)] shadow-sm"
              >
                看完了，去找画
              </button>
              <button
                onClick={() => setTutorialOpen(true)}
                className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-sm text-[var(--muted-foreground)] hover:bg-[#faf7f3]"
              >
                打开图文教程
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-1">想拼什么？搜一幅画开始</h2>
          <p className="text-sm text-[var(--muted-foreground)] mb-5">
            输入名字，或从搜索框下面的下拉选项里挑一幅；选中后就能生成图纸继续编辑。
          </p>

          <div ref={searchRef} className="relative max-w-2xl">
            <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-white px-4 py-3 shadow-sm focus-within:border-[var(--primary)]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--muted-foreground)] flex-shrink-0">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={query}
                onChange={event => { setQuery(event.target.value); setDropdownOpen(true); setSelectedId(null); }}
                onFocus={() => setDropdownOpen(true)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && filtered.length > 0) handleSelect(filtered[0]);
                  if (event.key === 'Escape') setDropdownOpen(false);
                }}
                placeholder="试试：小猫、爱心、星星、蘑菇…"
                className="flex-1 outline-none text-sm text-[var(--foreground)] bg-transparent"
                aria-expanded={dropdownOpen}
                aria-label="搜索画作"
              />
              {query && (
                <button
                  onClick={() => { setQuery(''); setSelectedId(null); setDropdownOpen(true); }}
                  className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-lg leading-none"
                  aria-label="清空搜索"
                >
                  ×
                </button>
              )}
              <button
                onClick={() => filtered.length > 0 && handleSelect(filtered[0])}
                className="px-4 py-1.5 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)]"
              >
                搜索
              </button>
            </div>

            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-auto rounded-xl border border-[var(--border)] bg-white p-2 shadow-xl">
                <div className="px-2 py-1.5 text-[11px] font-semibold tracking-wide text-[var(--muted-foreground)]">
                  {query ? `找到 ${filtered.length} 幅画作` : '可选的画作'}
                </div>
                {filtered.length > 0 ? filtered.map(template => (
                  <button
                    key={template.id}
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => handleSelect(template)}
                    className={`w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[#fdf6f0] ${selectedId === template.id ? 'bg-[#fff1ed]' : ''}`}
                  >
                    <BeadPattern grid={template.grid} palette={TEMPLATE_PALETTE} cellSize={5} gap={1} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[var(--foreground)]">{template.name}</span>
                      <span className="block truncate text-xs text-[var(--muted-foreground)]">{template.description}</span>
                    </span>
                  </button>
                )) : (
                  <div className="px-2 py-3 text-sm text-[var(--muted-foreground)]">
                    没找到这幅画。可以
                    <Link href="/new" className="mx-1 text-[var(--primary)] underline">上传自己的图片</Link>
                    或
                    <Link href="/new" className="mx-1 text-[var(--primary)] underline">用 AI 生成</Link>
                    。
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 max-w-2xl">
            <span className="text-xs text-[var(--muted-foreground)]">常见画：</span>
            {popular.map(template => (
              <button
                key={template.id}
                onClick={() => handleSelect(template)}
                className={`px-3 py-1.5 rounded-full border text-xs transition-colors ${selectedId === template.id ? 'border-[var(--primary)] bg-[#fff1ed] text-[var(--primary)]' : 'border-[var(--border)] bg-white text-[var(--muted-foreground)] hover:border-[var(--primary)]/50'}`}
              >
                {template.name}
              </button>
            ))}
          </div>

          {selected ? (
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 rounded-xl border border-[var(--border)] bg-[#fdf9f5] p-5">
              <BeadPattern grid={selected.grid} palette={TEMPLATE_PALETTE} cellSize={10} />
              <div className="flex-1">
                <div className="text-xs text-[var(--primary)] font-semibold mb-1">已选中</div>
                <h3 className="text-lg font-bold text-[var(--foreground)]">{selected.name}</h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">{selected.description}</p>
                <p className="text-xs text-[var(--muted-foreground)] mt-2">
                  图纸尺寸：{selected.grid[0].length} × {selected.grid.length} 格。进入编辑器后可以任意改颜色。
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={handleStart}
                    disabled={creating}
                    className="px-6 py-2.5 rounded-lg bg-[var(--primary)] text-white text-sm font-semibold hover:bg-[var(--primary-hover)] disabled:opacity-60"
                  >
                    {creating ? '正在生成图纸…' : '就用这幅，开始拼'}
                  </button>
                  <button
                    onClick={() => { setSelectedId(null); setQuery(''); setDropdownOpen(true); }}
                    className="px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm text-[var(--muted-foreground)] hover:bg-white"
                  >
                    换一幅
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] bg-white/60 px-5 py-7 text-center text-sm text-[var(--muted-foreground)]">
              从上面的下拉选项里挑一幅画，搜索后就能进入编辑器开始拼。
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
          )}

          <div className="mt-6 flex flex-wrap gap-4 text-xs">
            <button onClick={() => setStep('intro')} className="text-[var(--muted-foreground)] underline underline-offset-4 hover:text-[var(--primary)]">
              ← 再看一遍示例
            </button>
            <button onClick={() => setTutorialOpen(true)} className="text-[var(--muted-foreground)] underline underline-offset-4 hover:text-[var(--primary)]">
              不会画？打开教程
            </button>
            <Link href="/new" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:text-[var(--primary)]">
              我想自己上传图片 / AI 生成
            </Link>
          </div>
        </div>
      )}

      <TutorialModal open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </section>
  );
}
