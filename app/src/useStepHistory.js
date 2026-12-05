import { useLayoutEffect } from "react";

// A section can contain multiple views while the app route stays the same.
export function useStepHistory(page, key, state, restore) {
  useLayoutEffect(() => {
    const history = page.steps ??= [];
    if (page.step && page.step.key !== key) {
      const target = page.listBack ? history.map((step) => step.key).lastIndexOf(key) : -1;
      if (target >= 0) {
        page.stepScroll = history[target].scroll;
        history.splice(target);
      } else {
        history.push({ ...page.step, scroll: page.clickScroll });
      }
    }
    delete page.listBack;
    page.step = { key, state };
    page.back = () => {
      const previous = history.pop();
      if (!previous) return false;
      page.step = previous;
      page.stepScroll = previous.scroll;
      restore(previous.state);
      return true;
    };
    if (page.stepScroll != null) {
      window.scrollTo(0, page.stepScroll);
      delete page.stepScroll;
    }
    return () => { delete page.back; };
  });
}
