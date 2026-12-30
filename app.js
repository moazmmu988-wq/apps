const STATE_LABELS = {
  live: "شغال",
  testing: "بيتختبر",
  building: "بيتعمل دلوقتي",
  paused: "متوقف",
};

const FILTERS = [
  { id: "all", label: "الكل" },
  { id: "live", label: "شغال" },
  { id: "testing", label: "بيتختبر" },
  { id: "building", label: "بيتعمل دلوقتي" },
  { id: "paused", label: "متوقف" },
];

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function formatUpdated(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  } catch (e) {
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
}

function chip(state) {
  const label = STATE_LABELS[state] || state;
  const node = el("span", `chip chip-${state}`);
  node.appendChild(el("i"));
  node.appendChild(document.createTextNode(label));
  return node;
}

function linkButtons(item) {
  const row = el("div", "links");
  const links = item.links || {};
  if (links.apk) {
    const a = el("a", "btn btn-main", "نزّل الـAPK");
    a.href = links.apk;
    a.rel = "noopener";
    row.appendChild(a);
  }
  if (links.site) {
    const a = el("a", "btn", "افتح الموقع");
    a.href = links.site;
    a.rel = "noopener";
    row.appendChild(a);
  }
  if (links.repo) {
    const a = el("a", "btn", "الكود");
    a.href = links.repo;
    a.rel = "noopener";
    row.appendChild(a);
  }
  (links.extra || []).forEach((extra) => {
    const a = el("a", "btn", extra.label);
    a.href = extra.url;
    a.rel = "noopener";
    row.appendChild(a);
  });
  if (!row.children.length) {
    row.appendChild(el("p", "note", "لسه مفيش لينك — النسخة بتتجهز."));
  }
  return row;
}

function block(title, lines) {
  if (!lines || !lines.length) return null;
  const wrap = el("div", "block");
  wrap.appendChild(el("h4", null, title));
  const ul = el("ul");
  lines.forEach((line) => ul.appendChild(el("li", null, line)));
  wrap.appendChild(ul);
  return wrap;
}

function card(item, showEmptyShots) {
  const article = el("article", "card");

  const head = el("div", "card-head");
  head.appendChild(el("h3", "card-name", item.name));
  head.appendChild(chip(item.state));
  article.appendChild(head);

  if (item.tagline) article.appendChild(el("p", "tagline", item.tagline));

  if (item.shots && item.shots.length) {
    const strip = el("div", item.shots.length === 1 ? "shots shots-single" : "shots");
    item.shots.forEach((shot) => {
      const img = el("img");
      img.src = shot.src;
      img.alt = shot.alt || `${item.name} — صورة من التشغيل`;
      img.loading = "lazy";
      img.decoding = "async";
      strip.appendChild(img);
    });
    article.appendChild(strip);
  } else if (showEmptyShots !== false) {
    article.appendChild(el("p", "no-shots", "مفيش صور من تشغيل موثّق بعد."));
  }

  const blocks = el("div", "blocks");
  const built = block("اللي اتبنى", item.built);
  if (built) blocks.appendChild(built);
  const verified = block("اللي اتجرّب", item.verified);
  if (verified) blocks.appendChild(verified);
  if (item.verified_note) blocks.appendChild(el("p", "note", item.verified_note));
  if (blocks.children.length) article.appendChild(blocks);

  article.appendChild(linkButtons(item));
  return article;
}

function section(sec, activeFilter) {
  const items = (sec.items || []).filter(
    (item) => activeFilter === "all" || item.state === activeFilter
  );
  if (!items.length) return null;

  const wrap = el("section", "section");
  wrap.appendChild(el("h2", null, sec.title));
  const grid = el("div", sec.id === "sites" ? "grid grid-narrow" : "grid");
  items.forEach((item) => grid.appendChild(card(item, sec.showEmptyShots)));
  wrap.appendChild(grid);
  return wrap;
}

function render(data) {
  const content = document.getElementById("content");
  content.textContent = "";

  document.getElementById("updated").textContent =
    "آخر تحديث: " + formatUpdated(data.updated);

  const nav = document.getElementById("filters");
  nav.textContent = "";

  let active = "all";

  const draw = () => {
    content.textContent = "";
    (data.sections || []).forEach((sec) => {
      const node = section(sec, active);
      if (node) content.appendChild(node);
    });
    if (!content.children.length) {
      content.appendChild(el("p", "loading", "مفيش حاجة بالحالة دي."));
    }
    [...nav.children].forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.filter === active ? "true" : "false");
    });
  };

  FILTERS.forEach((f) => {
    const btn = el("button", "filter", f.label);
    btn.type = "button";
    btn.dataset.filter = f.id;
    btn.addEventListener("click", () => {
      active = f.id;
      draw();
    });
    nav.appendChild(btn);
  });

  draw();
}

fetch("apps.json", { cache: "no-cache" })
  .then((r) => {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  })
  .then(render)
  .catch(() => {
    const content = document.getElementById("content");
    content.textContent = "";
    content.appendChild(
      el("p", "error", "البيانات مش راضية تتحمّل. جرّب تحديث الصفحة.")
    );
  });
