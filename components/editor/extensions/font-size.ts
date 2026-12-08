import { Mark, mergeAttributes } from "@tiptap/core";

import {
  fontSizeCssValue,
  normalizeFontSize,
} from "@/lib/editor/font-size";

export const FontSize = Mark.create({
  name: "fontSize",

  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element) => normalizeFontSize(element.style.fontSize),
        renderHTML: (attributes) => {
          const value = fontSizeCssValue(attributes.size);
          return value ? { style: `font-size: ${value}` } : {};
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[style*='font-size']",
        getAttrs: (element) => {
          const size = normalizeFontSize(
            (element as HTMLElement).style.fontSize,
          );
          return size === null ? false : { size };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});
