import { useLayoutEffect, useRef, useState } from 'react';
import { t as tr } from '../i18n';
import type { KontaktProgram, KontaktSlot } from '../lib/kontakt';
import { channelLabel, matchKontakt, type KontaktRoute } from '../lib/kontakt-routing';
import type { PluginRef } from '../lib/types';

function countLabel(count: number, label: '个槽位' | '个程序') {
  return `${count} ${tr(label)}`;
}

function routeLabel(route: KontaktRoute): string {
  if (route.source === 'archive') return tr('音频转换前保存状态');
  if (route.incomplete) return tr('部分数据未识别');
  if (route.source === 'rack' || route.source === 'unassigned') return tr('仅显示机架');
  if (route.channel !== null) {
    const prefix = route.source === 'manual' ? tr('手动筛选') : tr('通道匹配');
    return `${prefix} · ${channelLabel(route.channel)}`;
  }
  return route.matches.length ? 'Omni' : tr('未确认轨道通道');
}

function explanation(route: KontaktRoute): string {
  if (route.source === 'archive') return tr('已渲染为音频；显示转换前保存的乐器状态，非当前运行插件。');
  if (route.incomplete) return tr('部分槽位或通道无法读取，已停用自动匹配。');
  if (route.source === 'unassigned') return tr('工程保存了此实例，但未找到指向它的轨道。');
  if (route.source === 'manual') return tr('仅预览所选通道和 Omni；不改变工程或导出。');
  if (route.source === 'rack') return tr('仅确认了机架，无法核实轨道的 MIDI 目标。');
  if (route.channel !== null) return tr('按工程保存的 MIDI 字段推测，包含 Omni；未验证实际发声。');
  return route.matches.length ? tr('所有可读槽位均为 Omni，接收任意 MIDI 通道。')
    : tr('工程没有明确的 MIDI 输出通道。可手动筛选，不会修改工程。');
}

function slotLabel(slot: KontaktSlot) {
  return slot.programs.length === 1 ? slot.programs[0].name
    : `${tr('槽位')} ${slot.index + 1} · ${countLabel(slot.programs.length, '个程序')}`;
}

/** A compact track summary, not an assertion about which program is sounding. */
export function rackSummary(slots: KontaktSlot[], route: KontaktRoute) {
  const matching = slots.filter(slot => route.matches.includes(slot.index));
  if (!matching.length) {
    if (route.channel !== null && !route.incomplete) return tr('没有匹配的槽位');
    return slots.length === 1 ? `${tr('仅显示机架')} · ${slotLabel(slots[0])}` : countLabel(slots.length, '个槽位');
  }
  const items = matching.slice(0, 2).map(slot => `${slot.index + 1} · ${slotLabel(slot)}`);
  if (matching.length > 2) items.push(`+${matching.length - 2}`);
  return items.join(' / ');
}

export function RackBadge({ slots, route, onOpen }: {
  slots: KontaktSlot[]; route: KontaktRoute; onOpen: () => void;
}) {
  return <div className="presetBadge rackBadge" title={explanation(route)}>
    <button type="button" aria-haspopup="dialog" onClick={onOpen}>
      <small>{routeLabel(route)}</small>
      <strong>{rackSummary(slots, route)}</strong>
      <span>{tr('查看音色槽位')} · {slots.length} <b aria-hidden="true">↗</b></span>
    </button>
  </div>;
}

function level(gain: number | null) {
  if (gain === null) return '—';
  if (!gain) return '−∞ dB';
  // Kontakt's saved gain doubles each 6 dB, not each 20 log10(2) dB.
  const db = Math.round(60 * Math.log2(gain)) / 10;
  return `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;
}
function position(pan: number | null) {
  if (pan === null) return '—';
  const amount = Math.round(pan * 100);
  return amount ? `${amount < 0 ? 'L' : 'R'}${Math.abs(amount)}` : tr('居中');
}

function Program({ program }: { program: KontaktProgram }) {
  return <div className="rackProgram">
    <div className="rackProgramName"><code>PC {program.number}</code><strong>{program.name}</strong></div>
    <span title={tr('音量')}>{level(program.gain)}</span><span title={tr('声像')}>{position(program.pan)}</span>
  </div>;
}
function Slot({ slot, matched }: { slot: KontaktSlot; matched: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const programs = slot.programs;
  return <li className={'rackSlot' + (matched ? ' rackMatched' : '')}>
    <div className="rackSlotHead">
      <b>{tr('槽位')} {String(slot.index + 1).padStart(2, '0')}</b>
      <span>MIDI {slot.channel === null ? '—' : channelLabel(slot.channel)}</span>
      <span>{tr('输出索引')} {slot.output ?? '—'}</span>
      {matched && <em>{tr('匹配')}</em>}
    </div>
    {programs.slice(0, expanded ? programs.length : 3).map(p => <Program key={p.number} program={p}/>)}
    {programs.length > 3 && <button className="morePrograms" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>{expanded ? tr('收起程序列表') : tr('展开程序列表')} · {programs.length}</button>}
  </li>;
}

export function UnassignedRacks({ racks }: { racks: PluginRef[] }) {
  // Only a reference from the currently displayed project can open its rack.
  const [selected, setSelected] = useState<PluginRef | null>(null);
  return <section className="unassignedRacks" aria-label={tr('未关联轨道')}>
    <div className="sectionLabel">{tr('未关联轨道')} <span>{racks.length}</span></div>
    {racks.map((plugin, i) => {
      const slots = plugin.kontaktSlots;
      const route = slots?.length ? matchKontakt(slots, 'unassigned', null, plugin.kontaktPartial) : null;
      const label = `${plugin.name} · #${i + 1}`;
      return <div className="pluginItem" key={i}>
        <span>{label}</span>
        {slots && route ? <>
          <RackBadge slots={slots} route={route} onOpen={() => setSelected(plugin)}/>
          {selected === plugin && <RackDialog title={`${tr('未关联轨道')} · #${i + 1}`}
            plugin={plugin} slots={slots} route={route} onClose={() => setSelected(null)}/>}
        </> : <small>{plugin.presetEncrypted ? tr('加密音源无法读取') : plugin.presetEmpty ? tr('未加载音源')
          : plugin.presetNames?.length ? tr('仅有文件引用') : tr('预设未识别')}</small>}
      </div>;
    })}
  </section>;
}

export function RackDialog({ title, plugin, slots, route, onChannel, onClose }: {
  title: string; plugin: PluginRef; slots: KontaktSlot[]; route: KontaktRoute;
  onChannel?: (value: number | null) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [all, setAll] = useState(false);
  useLayoutEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close(); }, []);
  useLayoutEffect(() => { if (list.current) list.current.scrollTop = 0; }, [all, route.channel]);
  const hits = route.matches.length;
  const unmatched = route.channel !== null && !hits && !route.incomplete;
  const visible = all || !hits ? slots : slots.filter(s => route.matches.includes(s.index));
  return <dialog className="rackDialog" ref={ref} aria-labelledby="rackTitle"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="rackBody">
      <div className="rackTitleBar">
        <div><small>{plugin.name} · {tr('音色槽位')} / {slots.length}</small><h2 id="rackTitle">{title}</h2></div>
        <button type="button" aria-label={tr('关闭音色槽位')} onClick={onClose}>×</button>
      </div>
      <div className="rackControls">
        <strong>{routeLabel(route)}</strong>
        {onChannel && !route.incomplete && route.source !== 'archive' && <select aria-label={tr('按通道筛选')}
          value={route.source === 'manual' ? route.channel ?? '' : ''}
          onChange={event => { setAll(false); onChannel(event.target.value ? Number(event.target.value) : null); }}>
          <option value="">{tr('自动 · 工程路由')}</option>
          {Array.from({ length: 64 }, (_, i) => <option key={i} value={i + 1}>MIDI {channelLabel(i + 1)}</option>)}
        </select>}
        {!!hits && hits < slots.length && <button onClick={() => setAll(!all)}>
          {all ? tr('只看匹配') : tr('全部槽位')} · {all ? hits : slots.length}</button>}
      </div>
      <p className="rackHint" aria-live="polite">{explanation(route)} {unmatched && tr('当前通道没有匹配，以下为机架全部槽位。')}</p>
      <ol className="rackList" ref={list} aria-label={tr('音色槽位')} tabIndex={0}>
        {visible.map(slot => <Slot slot={slot} key={slot.index} matched={route.matches.includes(slot.index)}/>)}
      </ol>
      <p className="rackFoot">{tr('PC 是可切换的程序编号，不表示当前选中项。输出索引从 0 开始。')}</p>
    </div>
  </dialog>;
}
