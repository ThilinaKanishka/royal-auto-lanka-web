import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Cleans HTML from the rich text editor before it is saved, so an article can
 * only contain the formatting the editor offers (no scripts, styles or forms).
 * YouTube embeds are allowed from youtube.com / youtube-nocookie.com only.
 */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "h2", "h3", "h4", "p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
      "blockquote", "code", "pre", "hr", "img", "table", "thead", "tbody", "tr", "th", "td",
      "colgroup", "col", "div", "iframe",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
      th: ["colspan", "rowspan", "colwidth"],
      td: ["colspan", "rowspan", "colwidth"],
      col: ["style"],
      div: ["data-youtube-video"],
      iframe: ["src", "width", "height", "allowfullscreen", "allow", "title", "loading", "referrerpolicy"],
      ol: ["start"],
    },
    allowedStyles: { col: { width: [/^\d+px$/], "min-width": [/^\d+px$/] } },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "http"] },
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "youtube.com"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const external = /^https?:\/\//i.test(attribs.href ?? "");
        return {
          tagName,
          attribs: external ? { ...attribs, target: "_blank", rel: "noopener noreferrer" } : { ...attribs, target: "", rel: "" },
        };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } }),
      iframe: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: "lazy", allowfullscreen: "true", referrerpolicy: "strict-origin-when-cross-origin", title: attribs.title || "YouTube video" },
      }),
    },
  }).replace(/ (target|rel)=""/g, "");
}
