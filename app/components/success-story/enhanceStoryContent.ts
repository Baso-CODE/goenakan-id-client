/**
 * Group only consecutive, image-only top-level blocks and make tables scrollable.
 * Operates on the already rendered editor HTML; never rewrites its content,
 * source URLs, alt text, links, captions or cell contents.
 */
function element(node: Node): HTMLElement | null {
  return node.nodeType === 1 ? node as HTMLElement : null;
}

function whitespace(node: Node): boolean {
  return node.nodeType === 3 && !(node.textContent ?? "").trim();
}

function imageOnly(node: Node): node is HTMLElement {
  const el = element(node);
  if (!el) return false;
  if (el.tagName === "IMG") return el.hasAttribute("src") || el.hasAttribute("srcset");
  if (!["P", "DIV", "A", "SPAN"].includes(el.tagName)) return false;
  const children = Array.from(el.childNodes).filter(child => !whitespace(child));
  return children.length === 1 && imageOnly(children[0]);
}

function gapOnly(node: Node): boolean {
  if (whitespace(node)) return true;
  const el = element(node);
  // Ignore only empty, attribute-free editor paragraphs between images.
  return !!el && el.tagName === "P" && el.attributes.length === 0 &&
    Array.from(el.childNodes).every(child => whitespace(child) || element(child)?.tagName === "BR");
}

export function enhanceStoryContent(root: HTMLElement, isEn: boolean): void {
  const doc = root.ownerDocument;
  for (const table of root.querySelectorAll("table")) {
    // Nested tables are kept inside their parent cell, not separately promoted.
    if (table.parentElement?.closest("table")) continue;
    let wrap = table.parentElement;
    if (!wrap?.classList.contains("gss-table-scroll")) {
      wrap = doc.createElement("div");
      wrap.className = "gss-table-scroll";
      table.before(wrap);
      wrap.append(table);
    }
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", table.caption?.textContent?.trim() ||
      (isEn ? "Table (scroll horizontally if needed)" : "Tabel (geser horizontal jika diperlukan)"));
    wrap.tabIndex = 0;
  }

  let images: HTMLElement[] = [];
  let pendingGaps: Node[] = [];
  let internalGaps: Node[] = [];
  const flush = () => {
    if (images.length === 1) {
      images[0].classList.add("gss-single-media");
    } else if (images.length > 1) {
      const gallery = doc.createElement("div");
      gallery.className = "gss-media-gallery";
      // Two and four images form balanced pairs; other runs use up to three columns.
      gallery.dataset.columns = images.length === 2 || images.length === 4 ? "2" : "3";
      root.insertBefore(gallery, images[0]);
      for (const image of images) {
        const tile = doc.createElement("div");
        tile.className = "gss-media-tile";
        gallery.append(tile);
        tile.append(image);
      }
      for (const gap of internalGaps) gap.parentNode?.removeChild(gap);
    }
    images = [];
    pendingGaps = [];
    internalGaps = [];
  };

  // Snapshot before moving any node. Existing galleries are treated as boundaries,
  // so running again (Strict Mode, locale change) never nests or duplicates them.
  for (const node of Array.from(root.childNodes)) {
    if (imageOnly(node)) {
      if (images.length) internalGaps.push(...pendingGaps);
      pendingGaps = [];
      images.push(node);
    } else if (images.length && gapOnly(node)) {
      pendingGaps.push(node);
    } else {
      flush();
    }
  }
  flush();
}
