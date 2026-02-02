import { $markAttr, $markSchema, $command } from '@milkdown/utils';
import { toggleMark } from '@milkdown/prose/commands';
import type { Ctx } from '@milkdown/ctx';
import type { MarkType } from '@milkdown/prose/model';

export const fontSizeAttr = $markAttr('fontSize');

export const fontSizeSchema = $markSchema('fontSize', (ctx) => ({
  attrs: {
    size: {
      default: null,
    },
  },
  parseDOM: [
    {
      tag: 'span[data-font-size]',
      getAttrs: (dom) => ({
        size: (dom as HTMLElement).getAttribute('data-font-size'),
      }),
    },
    {
      style: 'font-size',
      getAttrs: (value) => {
        if (typeof value === 'string' && value) {
          return { size: value };
        }
        return false;
      },
    },
  ],
  toDOM: (mark) => [
    'span',
    {
      'data-font-size': mark.attrs.size,
      style: `font-size: ${mark.attrs.size}`,
      ...ctx.get(fontSizeAttr.key)(mark),
    },
  ],
  parseMarkdown: {
    match: () => false,
    runner: () => {
      // HTML parsing is handled by commonmark
    },
  },
  toMarkdown: {
    match: (mark) => mark.type.name === 'fontSize',
    runner: (state, mark, _node) => {
      const size = mark.attrs.size;
      if (size) {
        state.withMark(mark, 'html', `<span style="font-size: ${size}">`);
      }
    },
  },
}));

export const setFontSizeCommand = $command(
  'SetFontSize',
  (ctx: Ctx) =>
    (size?: string | null) =>
    (state, dispatch) => {
      if (!dispatch) return false;
      const { from, to, empty } = state.selection;
      if (empty) return false;

      const markType: MarkType = fontSizeSchema.type(ctx);

      if (size === null || size === undefined) {
        dispatch(state.tr.removeMark(from, to, markType));
      } else {
        dispatch(state.tr.addMark(from, to, markType.create({ size })));
      }
      return true;
    }
);

export const toggleFontSizeCommand = $command(
  'ToggleFontSize',
  (ctx: Ctx) =>
    (size?: string) =>
    (state, dispatch) => {
      const markType: MarkType = fontSizeSchema.type(ctx);
      return toggleMark(markType, { size })(state, dispatch);
    }
);
