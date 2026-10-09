import { useEffect, useLayoutEffect, useRef } from "react";

function resizeTextArea(element: HTMLTextAreaElement) {
  element.style.height = "auto";
  element.style.height = `${element.scrollHeight}px`;
}

// Browser sizing and focus behavior stay local to the composer.
export default function useComposerTextarea(
  message: string,
  animatePlaceholder: boolean,
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    let active = true;
    let previousWidth = -1;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== previousWidth) {
        previousWidth = entry.contentRect.width;
        resizeTextArea(element);
      }
    });
    observer.observe(element);
    document.fonts.ready.then(() => {
      if (active) resizeTextArea(element);
    });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (textareaRef.current) resizeTextArea(textareaRef.current);
  }, [animatePlaceholder, message]);

  useEffect(() => {
    if (!animatePlaceholder) return;
    // Show the native blinking caret without taking focus from another control.
    if (document.activeElement === document.body) {
      textareaRef.current?.focus({ preventScroll: true });
    }
  }, [animatePlaceholder]);

  return textareaRef;
}
