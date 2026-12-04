// ============================================================================
// 伴随式绘本创作者调参台（Studio Inspector）
// 默认完全静默隐藏（0 UI 污染）；按 F2 或访问 ?studio=1 唤醒。
// 支持所见即所得微调任意 3D 场景板块、微立面纸牌、地面涂鸦的坐标/大小/旋转/镜头微调与生长速率，
// 支持本地暂存与一键导出 JSON 清单，无需每次修改小参数都找 AI 对话。
// ============================================================================

import * as THREE from 'three';
import { saveManifestOverrides, clearManifestOverrides } from '../config/bookManifest.js';

export function mountStudioInspector({ manifest, registry, onFocusTarget }) {
  let panel = null;
  let visible = new URLSearchParams(window.location.search).get('studio') === '1';

  function ensureDOM() {
    if (panel) return;
    const style = document.createElement('style');
    style.textContent = `
      .lyu-studio {
        position: fixed; top: 68px; right: 16px; z-index: 60;
        width: 306px; max-height: calc(100vh - 88px); overflow-y: auto;
        background: rgba(32, 30, 28, 0.92); color: #F7F4EC;
        border: 1px solid rgba(255,255,255,0.14); border-radius: 14px;
        padding: 14px; font: 13px/1.45 "Microsoft YaHei UI", system-ui, sans-serif;
        box-shadow: 0 12px 32px rgba(0,0,0,0.28); backdrop-filter: blur(8px);
      }
      .lyu-studio.hidden { display: none; }
      .lyu-studio h3 { font-size: 14px; margin: 0 0 10px; display:flex; justify-content:space-between; align-items:center; color:#F8C974; }
      .lyu-studio .st-row { margin-bottom: 8px; }
      .lyu-studio label { display:flex; justify-content:space-between; font-size:12px; color:#D7D1C7; margin-bottom:2px; }
      .lyu-studio select, .lyu-studio input[type="range"] { width: 100%; accent-color: #F49B64; }
      .lyu-studio select { background:#2D2A27; color:#FFF; border:1px solid #524C46; border-radius:6px; padding:5px 6px; }
      .lyu-studio .st-btns { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:10px; }
      .lyu-studio button {
        background:#3D3935; color:#FAF7F0; border:1px solid #5C554E; border-radius:7px;
        padding:6px 8px; font-size:12px; cursor:pointer;
      }
      .lyu-studio button:hover { background:#504A44; }
      .lyu-studio button.primary { background:#D97248; border-color:#E88961; color:#FFF; }
      .lyu-studio .st-hint { font-size:11px; color:#A8A196; margin-top:8px; }
    `;
    document.head.appendChild(style);

    panel = document.createElement('div');
    panel.className = 'lyu-studio' + (visible ? '' : ' hidden');
    panel.addEventListener('pointerdown', e => e.stopPropagation());
    panel.addEventListener('pointermove', e => e.stopPropagation());
    panel.addEventListener('wheel', e => e.stopPropagation());
    document.body.appendChild(panel);
    renderUI('stages', manifest.stages[0]?.id);
  }

  function renderUI(groupKey, selectedId) {
    const list = manifest[groupKey] || [];
    const item = list.find(x => x.id === selectedId) || list[0];
    if (!item) return;

    panel.innerHTML = `
      <h3><span>绘本画布调参台 (F2)</span></h3>
      <div class="st-row">
        <label>元素分类</label>
        <select id="st-cat">
          <option value="stages" ${groupKey === 'stages' ? 'selected' : ''}>3D 互动场景板块 (${manifest.stages.length})</option>
          <option value="standees" ${groupKey === 'standees' ? 'selected' : ''}>树立微立面纸牌 (${manifest.standees.length})</option>
          <option value="decals" ${groupKey === 'decals' ? 'selected' : ''}>地面彩铅涂鸦 (${manifest.decals.length})</option>
        </select>
      </div>
      <div class="st-row">
        <label>选择对象</label>
        <select id="st-item">
          ${list.map(it => `<option value="${it.id}" ${it.id === item.id ? 'selected' : ''}>${it.title || it.id}</option>`).join('')}
        </select>
      </div>
      <div id="st-fields"></div>
      <div class="st-btns">
        <button type="button" id="st-focus">镜头定位过去</button>
        ${groupKey === 'stages' ? '<button type="button" id="st-replay">重播 0→1 生长</button>' : '<button type="button" id="st-save-quick">暂存本地</button>'}
        <button type="button" class="primary" id="st-save">保存本地生效</button>
        <button type="button" id="st-export">导出 JSON</button>
      </div>
      <div class="st-btns" style="grid-template-columns:1fr;margin-top:6px">
        <button type="button" id="st-reset">恢复默认出厂坐标</button>
      </div>
      <div class="st-hint">提示：按 F2 随时开关此面板；导出 JSON 后可永久入库。</div>
    `;

    const fieldsEl = panel.querySelector('#st-fields');
    const addSlider = (label, min, max, step, val, onInput) => {
      const row = document.createElement('div');
      row.className = 'st-row';
      row.innerHTML = `<label><span>${label}</span><b class="v">${Number(val).toFixed(2)}</b></label>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${val}" />`;
      const inp = row.querySelector('input');
      const vEl = row.querySelector('.v');
      inp.addEventListener('input', () => {
        const num = parseFloat(inp.value);
        vEl.textContent = num.toFixed(2);
        onInput(num);
      });
      fieldsEl.appendChild(row);
    };

    const limX = manifest.worldBounds?.limitX || 50;
    const limZ = manifest.worldBounds?.limitZ || 48;
    addSlider('X 坐标 (左右)', -limX, limX, 0.2, item.x, (v) => { item.x = v; syncLiveObject(groupKey, item); });
    addSlider('Z 坐标 (前后)', -limZ, limZ, 0.2, item.z, (v) => { item.z = v; syncLiveObject(groupKey, item); });

    if (groupKey === 'stages') {
      addSlider('旋转角 (°)', -180, 180, 1, item.rotDeg || 0, (v) => { item.rotDeg = v; syncLiveObject(groupKey, item); });
      addSlider('整体缩放', 0.4, 1.6, 0.02, item.scale ?? 1, (v) => { item.scale = v; syncLiveObject(groupKey, item); });
      addSlider('0→1 生长速率', 0.4, 2.0, 0.05, item.buildSpeed ?? 1, (v) => { item.buildSpeed = v; syncLiveObject(groupKey, item); });
      addSlider('微调镜头俯角 Pitch', 20, 68, 1, item.cam.pitchDeg, (v) => { item.cam.pitchDeg = v; });
      addSlider('微调镜头水平角 Yaw', -80, 30, 1, item.cam.yawDeg, (v) => { item.cam.yawDeg = v; });
      addSlider('微调镜头远近 Zoom', 0.65, 2.0, 0.02, item.cam.zoom, (v) => { item.cam.zoom = v; });
      const chkRow = document.createElement('div');
      chkRow.className = 'st-row';
      chkRow.innerHTML = `<label style="cursor:pointer"><span>离开区域自动收起 (1→0)</span><input type="checkbox" id="st-col" ${item.collapsible ? 'checked' : ''} /></label>`;
      chkRow.querySelector('#st-col').addEventListener('change', (e) => { item.collapsible = e.target.checked; });
      fieldsEl.appendChild(chkRow);
    } else if (groupKey === 'standees') {
      addSlider('立牌高度', 0.5, 3.0, 0.04, item.height, (v) => { item.height = v; syncLiveObject(groupKey, item); });
    } else if (groupKey === 'decals') {
      addSlider('贴纸宽度', 0.3, 9.5, 0.05, item.width, (v) => { item.width = v; syncLiveObject(groupKey, item); });
      addSlider('旋转角 (°)', -180, 180, 1, item.rotDeg || 0, (v) => { item.rotDeg = v; syncLiveObject(groupKey, item); });
    }

    panel.querySelector('#st-cat').addEventListener('change', e => renderUI(e.target.value, null));
    panel.querySelector('#st-item').addEventListener('change', e => renderUI(groupKey, e.target.value));
    panel.querySelector('#st-focus').addEventListener('click', () => onFocusTarget && onFocusTarget(item.x, item.z));

    const replayBtn = panel.querySelector('#st-replay');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        const inst = registry.stages.get(item.id);
        if (inst && inst.replayBuild) inst.replayBuild(item.buildSpeed ?? 1);
      });
    }

    const doSave = () => {
      saveManifestOverrides(manifest);
      const btn = panel.querySelector('#st-save');
      if (btn) { const old = btn.textContent; btn.textContent = '已保存生效 ✓'; setTimeout(() => { btn.textContent = old; }, 1000); }
    };
    panel.querySelector('#st-save').addEventListener('click', doSave);
    const qBtn = panel.querySelector('#st-save-quick');
    if (qBtn) qBtn.addEventListener('click', doSave);

    panel.querySelector('#st-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'book-manifest.json';
      a.click();
    });

    panel.querySelector('#st-reset').addEventListener('click', () => {
      clearManifestOverrides();
      window.location.reload();
    });
  }

  function syncLiveObject(groupKey, item) {
    if (groupKey === 'stages') {
      const inst = registry.stages.get(item.id);
      if (!inst) return;
      inst.cx = item.x; inst.cz = item.z;
      inst.root.position.set(item.x, 0, item.z);
      if (typeof item.rotDeg === 'number') {
        inst.rotY = THREE.MathUtils.degToRad(-item.rotDeg);
        inst.root.rotation.y = inst.rotY;
      }
      if (inst.house) {
        inst.scale = item.scale;
        inst.house.scale.setScalar(item.scale);
      } else {
        inst.scale = item.scale;
        inst.root.scale.setScalar(item.scale);
      }
      inst.buildSpeed = item.buildSpeed ?? 1.0;
      if (inst.syncColliders) inst.syncColliders(inst.state === 'building' || inst.state === 'ready');
    } else if (groupKey === 'standees') {
      const s = registry.standees.get(item.id);
      if (!s) return;
      s.x = item.x; s.z = item.z;
      s.group.position.set(item.x, 0, item.z);
      const ratio = item.height / (s.baseHeight || item.height);
      s.group.scale.setScalar(ratio);
    } else if (groupKey === 'decals') {
      const d = registry.decals.get(item.id);
      if (!d) return;
      d.x = item.x; d.z = item.z;
      d.holder.position.x = item.x;
      d.holder.position.z = item.z;
      d.holder.rotation.y = THREE.MathUtils.degToRad(-item.rotDeg);
      d.baseRot = d.holder.rotation.y;
      const ratio = item.width / (d.baseWidth || item.width);
      d.mesh.scale.set(ratio, ratio, 1);
    }
  }

  if (visible) ensureDOM();

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      e.preventDefault();
      visible = !visible;
      ensureDOM();
      panel.classList.toggle('hidden', !visible);
    }
  });
}
