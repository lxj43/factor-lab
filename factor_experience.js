(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const memory = (storage, key, value) => {
    try {
      if (value === undefined) return window[storage].getItem(key);
      window[storage].setItem(key, value);
    } catch (_) {}
    return null;
  };

  function animateOpening(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};
    const start = performance.now();
    let frame;
    const stars = Array.from({length: 93}, (_, i) => ({
      x: ((i * 0.6180339887499) % 1), y: ((i * 0.7548776662467) % 1), phase: i * 1.7
    }));
    const candles = Array.from({length: 33}, (_, i) => {
      const base = Math.sin(i * .38) * .11 + Math.sin(i * .83) * .055 - i * .011;
      return {base, close: base + Math.sin(i * 1.91) * .105, range: .033 + (i % 3) * .021};
    });

    function render(ms) {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 1.75);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const seconds = reduced.matches ? 2.2 : (ms - start) / 1000;
      const arrival = 1 - Math.exp(-seconds * 2.9);
      const compact = width < 650;
      const cx = width * .72;
      const cy = height * (compact ? .51 : .47);
      const size = Math.min(width * (compact ? .64 : .37), height * .63) * (.84 + arrival * .16);
      const horizon = height * .57;

      for (const star of stars) {
        const glow = .2 + .15 * Math.sin(seconds * 1.1 + star.phase);
        ctx.fillStyle = "rgba(177,225,204," + glow + ")";
        const pixel = star.phase % 3 < 1 ? 1.6 : 1;
        ctx.fillRect(width * (.22 + star.x * .78), height * star.y, pixel, pixel);
      }

      // The grid converges at the same horizon as the orbital scene.
      ctx.beginPath();
      for (let i = -12; i <= 12; i++) {
        ctx.moveTo(cx + i * width * .023, horizon);
        ctx.lineTo(cx + i * width * .155, height);
      }
      for (let i = 1; i <= 10; i++) {
        const offset = (i + (seconds * .43) % 1) / 11;
        const y = horizon + offset * offset * (height - horizon);
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      const grid = ctx.createLinearGradient(0, horizon, 0, height);
      grid.addColorStop(0, "#38ccae00");
      grid.addColorStop(.44, "#60ddbf2a");
      grid.addColorStop(1, "#60ddbf04");
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Project circles tilted into three planes, then run light along their depth.
      function point(angle, radius, tilt, twist = -.38) {
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * Math.cos(tilt);
        const z = Math.sin(angle) * radius * Math.sin(tilt);
        const perspective = 1 / (1 + z / (size * 3.8));
        return [cx + (x * Math.cos(twist) - y * Math.sin(twist)) * perspective,
                cy + (x * Math.sin(twist) + y * Math.cos(twist)) * perspective];
      }
      function ring(radius, tilt, begin, span, color, weight, twist, blur = 0) {
        ctx.beginPath();
        const steps = Math.max(8, Math.ceil(65 * span / (Math.PI * 2)));
        for (let i = 0; i <= steps; i++) {
          const [x,y] = point(begin + span * i / steps, radius, tilt, twist);
          if (i) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.shadowColor = color;
        ctx.shadowBlur = blur;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      const orbital = [
        [.46, .78, "#cfaa615d", "#ffe2a8", -.31],
        [.59, .87, "#568d8269", "#77f7d4", -.32],
        [.71, .85, "#f6b8617a", "#fcd38f", -.32],
        [.78, .99, "#75d8c449", "#68f8d5", -.32],
        [.87, 1.13, "#c19b665e", "#ffdc9a", -.32],
        [.74, 1.02, "#64d4b846", "#7eeccf", .67],
        [.55, .81, "#9ed8bc38", "#e6fbc1", -1.13]
      ];
      for (let i = 0; i < orbital.length; i++) {
        const [r, tilt, faint, light, twist] = orbital[i];
        const radius = size * r;
        const spin = seconds * ((i % 2 ? -.18 : .23) + i * .021) + i * 1.27;
        ring(radius, tilt, 0, Math.PI * 2, faint, i === 2 ? 1.8 : .8, twist);
        ring(radius, tilt, spin, 1.36, faint, 4, twist, 16);
        ring(radius, tilt, spin + .25, 1.11, light, i === 2 ? 2.1 : 1.25, twist, 8);
        const [x,y] = point(spin + 1.36, radius, tilt, twist);
        ctx.fillStyle = light;
        ctx.shadowColor = light;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(x, y, i === 2 ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (let i = 0; i < 64; i++) {
        const angle = i * Math.PI / 32;
        const outer = point(angle, size * .835, .99, -.32);
        const inner = point(angle, size * (i % 4 ? .823 : .81), .99, -.32);
        ctx.beginPath();
        ctx.moveTo(...inner);
        ctx.lineTo(...outer);
        ctx.lineWidth = i % 4 ? .65 : 1.15;
        ctx.strokeStyle = i % 4 ? "#cff4d743" : "#ffde9d91";
        ctx.stroke();
      }

      const span = width * (compact ? .72 : .51);
      const originX = width * (compact ? .31 : .47);
      const originY = height * (compact ? .68 : .69);
      const step = span / candles.length;
      ctx.save();
      ctx.globalAlpha = .6 * arrival;
      const pulse = Math.floor(seconds * 5) % (candles.length + 8);
      candles.forEach(({base, close, range}, i) => {
        const x = originX + i * step, y = originY + base * size;
        const end = originY + close * size;
        const rising = end < y, highlight = Math.abs(i - pulse) < 3;
        const color = rising ? "#8bffe1" : "#edbd76";
        ctx.strokeStyle = color;
        ctx.fillStyle = rising ? "#55dabfa3" : "#c18b4c99";
        ctx.shadowColor = color;
        ctx.shadowBlur = highlight ? 16 : 0;
        ctx.beginPath();
        ctx.moveTo(x, Math.min(y,end) - range * size);
        ctx.lineTo(x, Math.max(y,end) + range * size);
        ctx.stroke();
        const bar = Math.max(2, step * .46);
        ctx.fillRect(x - bar / 2, Math.min(y,end), bar, Math.max(2, Math.abs(y-end)));
      });
      ctx.restore();
      if (!reduced.matches) frame = requestAnimationFrame(render);
    }
    render(start);
    const restart = () => {
      cancelAnimationFrame(frame);
      render(performance.now());
    };
    addEventListener("resize", restart);
    reduced.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", restart);
      reduced.removeEventListener("change", restart);
    };
  }

  function opening() {
    const seen = memory("sessionStorage", "factor-lab-entered");
    if (!document.body.classList.contains("market-page") || seen) return false;
    const stage = document.createElement("section");
    stage.className = "fl-opening";
    stage.setAttribute("aria-labelledby", "fl-opening-title");
    stage.innerHTML = '<div class="fl-opening-scene" aria-hidden="true"><canvas></canvas>' +
      '<img class="fl-researcher" src="assets/factor-researcher.png" alt="" fetchpriority="high">' +
      '<div class="fl-opening-haze"></div></div><div class="fl-opening-light" aria-hidden="true"></div>' +
      '<div class="fl-opening-copy"><span class="fl-mark" aria-hidden="true">F</span>' +
      '<h1 id="fl-opening-title">Factor Lab</h1><p>市场行情与因子研究</p>' +
      '<button type="button">进入看板 <span aria-hidden="true">↗</span></button></div>';
    const background = Array.from(document.body.children).filter(element => element.tagName !== "TEMPLATE");
    background.forEach(element => { element.inert = true; });
    document.body.classList.add("fl-opening-active");
    document.body.append(stage);
    const stop = animateOpening(stage.querySelector("canvas"));
    const button = stage.querySelector("button");
    button.focus({preventScroll: true});
    button.addEventListener("click", () => {
      memory("sessionStorage", "factor-lab-entered", "1");
      stage.classList.add("fl-opening-leaving");
      button.disabled = true;
      setTimeout(() => {
        stop();
        stage.remove();
        background.forEach(element => { element.inert = false; });
        document.body.classList.remove("fl-opening-active");
        assistant();
        document.querySelector("nav [aria-current='page']")?.focus({preventScroll: true});
      }, reduced.matches ? 0 : 760);
    }, {once: true});
    return true;
  }

  function context() {
    if (document.body.classList.contains("market-page")) {
      if (location.hash !== "#history") {
        return {page: "intraday", symbols: [get("intraday-name").dataset.symbol || "sh000300"]};
      }
      const boards = [...document.querySelectorAll("#market-boards [data-assistant-symbols]")];
      const current = boards.find(board => board.dataset.assistantCurrent) || boards[0];
      const ids = board => (board?.dataset.assistantSymbols || "").split(",").filter(Boolean);
      return {page: "history", symbols: [...new Set([...ids(current), ...boards.flatMap(ids)])],
        start: current?.dataset.assistantStart, end: current?.dataset.assistantEnd};
    }
    if (get("holdings-source")) return {page: "holdings", factor: get("factor")?.value, date: get("date")?.value};
    return {page: get("factor-search") ? "library" : "backtest"};
  }

  function renderReply(target, content) {
    const entities = {amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " "};
    const text = content.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (raw, entity) => {
      if (!entity.startsWith("#")) return entities[entity.toLowerCase()] ?? raw;
      const number = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : raw;
    }).replace(/\\([*._#`])/g, "$1");
    const inline = (node, value) => {
      for (const part of value.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          const bold = document.createElement("strong");
          bold.textContent = part.slice(2, -2);
          node.append(bold);
        } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          const code = document.createElement("code");
          code.textContent = part.slice(1, -1);
          node.append(code);
        } else {
          node.append(document.createTextNode(part));
        }
      }
    };
    target.replaceChildren();
    let list = null;
    for (const line of text.split(/\r?\n/)) {
      const bullet = line.trim().match(/^([-*]|\d+[.)])\s+(.+)$/);
      if (bullet) {
        const tag = /^\d/.test(bullet[1]) ? "OL" : "UL";
        if (list?.tagName !== tag) {
          list = document.createElement(tag);
          if (tag === "OL") list.start = parseInt(bullet[1], 10);
          target.append(list);
        }
        const item = document.createElement("li");
        inline(item, bullet[2]);
        list.append(item);
        continue;
      }
      list = null;
      if (!line.trim()) continue;
      const heading = line.match(/^#{1,6}\s+(.+)$/);
      const paragraph = document.createElement(heading ? "h3" : "p");
      inline(paragraph, heading ? heading[1] : line.trim());
      target.append(paragraph);
    }
  }

  function assistant() {
    const root = document.createElement("aside");
    root.className = "fl-assistant";
    root.setAttribute("aria-label", "DeepSeek 看板助手");
    root.innerHTML = '<button type="button" class="fl-launch" aria-label="打开 DeepSeek 看板助手，可拖动" ' +
      'aria-controls="fl-chat" aria-expanded="false"><img src="assets/factor-caishen.png" alt="" draggable="false"><span>财神爷</span></button>' +
      '<section id="fl-chat" class="fl-chat" hidden aria-labelledby="fl-chat-title">' +
      '<header><div class="fl-chat-identity"><img src="assets/factor-caishen.png" alt="" draggable="false"><div><h2 id="fl-chat-title">财神爷</h2><p>DeepSeek 看板助手</p></div></div>' +
      '<button type="button" aria-label="关闭对话">×</button></header>' +
      '<div class="fl-log" role="log" aria-label="对话记录">' +
      '<p class="fl-message">可以跨看板查行情、估值、因子和持仓。你提交的问题和相关数据会发送给 DeepSeek。</p></div>' +
      '<form><textarea aria-label="向 DeepSeek 提问" maxlength="2000" placeholder="输入问题…" rows="2" required></textarea>' +
      '<button type="submit">发送</button></form></section>';
    document.body.append(root);

    const launch = root.querySelector(".fl-launch"), panel = get("fl-chat");
    const log = root.querySelector(".fl-log"), form = root.querySelector("form");
    const input = form.querySelector("textarea"), send = form.querySelector("button");
    const historyKey = "factor-lab-assistant-history";
    let conversation = [], drag, skipClick = false;
    const updateSide = x => { root.dataset.edge = x + launch.offsetWidth / 2 < innerWidth / 2 ? "left" : "right"; };
    const position = (x, y) => {
      x = Math.max(8, Math.min(x, innerWidth - launch.offsetWidth - 8));
      y = Math.max(8, Math.min(y, innerHeight - launch.offsetHeight - 8));
      root.style.left = x + "px";
      root.style.top = y + "px";
      root.style.right = "auto";
      root.style.bottom = "auto";
      updateSide(x);
    };
    const placePanel = () => {
      const box = launch.getBoundingClientRect();
      const rect = panel.getBoundingClientRect();
      const x = root.dataset.edge === "left" ? box.left : box.right - rect.width;
      let y = box.top - rect.height - 12;
      if (y < 8) y = box.bottom + 12;
      panel.style.left = Math.max(8, Math.min(innerWidth - rect.width - 8, x)) + "px";
      panel.style.top = Math.max(8, Math.min(innerHeight - rect.height - 8, y)) + "px";
    };
    function toggle(open) {
      panel.hidden = !open;
      launch.setAttribute("aria-expanded", String(open));
      if (open) {
        updateSide(launch.getBoundingClientRect().left);
        placePanel();
        input.focus({preventScroll:true});
      } else {
        launch.focus({preventScroll:true});
      }
    }
    try {
      const saved = JSON.parse(memory("localStorage", "factor-lab-assistant-position"));
      if (Array.isArray(saved) && saved.every(Number.isFinite)) position(saved[0], saved[1]);
    } catch (_) {}

    launch.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary) return;
      const box = launch.getBoundingClientRect();
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, left: box.left, top: box.top, moved: false};
      launch.setPointerCapture(event.pointerId);
    });
    launch.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      launch.classList.add("fl-dragging");
      position(drag.left + dx, drag.top + dy);
      if (!panel.hidden) placePanel();
    });
    const finish = event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moved) {
        skipClick = true;
        setTimeout(() => { skipClick = false; }, 0);
        const box = launch.getBoundingClientRect();
        memory("localStorage", "factor-lab-assistant-position", JSON.stringify([box.left, box.top]));
      }
      drag = null;
      launch.classList.remove("fl-dragging");
    };
    launch.addEventListener("pointerup", finish);
    launch.addEventListener("pointercancel", finish);
    launch.addEventListener("lostpointercapture", finish);
    launch.addEventListener("click", () => { if (!skipClick) toggle(panel.hidden); });
    panel.querySelector("header button").addEventListener("click", () => toggle(false));
    root.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) toggle(false);
    });
    addEventListener("resize", () => {
      if (root.style.left) {
        const box = launch.getBoundingClientRect();
        position(box.left, box.top);
      }
      if (!panel.hidden) placePanel();
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!send.disabled) form.requestSubmit();
      }
    });
    function append(message, kind) {
      const row = document.createElement("div");
      row.className = "fl-message " + kind;
      row.textContent = message;
      log.append(row);
      log.scrollTop = log.scrollHeight;
      return row;
    }
    try {
      const saved = JSON.parse(memory("sessionStorage", historyKey));
      if (Array.isArray(saved)) {
        conversation = saved.slice(-8).filter(item => item && typeof item.content === "string" &&
          ["user", "assistant"].includes(item.role));
        conversation.forEach(item => {
          const row = append(item.content, item.role === "user" ? "fl-user" : "");
          if (item.role === "assistant") renderReply(row, item.content);
        });
      }
    } catch (_) {}

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question || send.disabled) return;
      append(question, "fl-user");
      input.value = "";
      send.disabled = true;
      const waiting = append("正在读取看板数据…", "");
      try {
        const response = await fetch("/api/assistant", {method: "POST", headers: {"Content-Type": "application/json"},
          body: JSON.stringify({question, history: conversation.slice(-8), context: context()})});
        const data = await response.json();
        if (!response.ok || !data.answer) throw new Error(data.error || "暂时没有收到回复。");
        renderReply(waiting, data.answer);
        conversation.push({role: "user", content: question}, {role: "assistant", content: data.answer});
        conversation = conversation.slice(-8);
        memory("sessionStorage", historyKey, JSON.stringify(conversation));
      } catch (error) {
        waiting.textContent = error.message || "连接中断，请重试。";
        waiting.classList.add("fl-error");
        if (!input.value) input.value = question;
      } finally {
        send.disabled = false;
        log.scrollTop = log.scrollHeight;
        if (!panel.hidden && (document.activeElement === send || document.activeElement === document.body)) {
          input.focus({preventScroll: true});
        }
      }
    });
  }

  if (!opening()) assistant();
})();
