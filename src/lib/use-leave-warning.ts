import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useModal } from "@/components/modals/ModalContext";

/**
 * Asks before unsaved changes are lost: on links to another page, and on closing or reloading the tab.
 * The browser's back button and pages opened from the search or notification menus are not covered.
 */
export function useLeaveWarning(hasChanges: boolean) {
  const router = useRouter();
  const { confirm } = useModal();

  useEffect(() => {
    if (!hasChanges) return;

    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = async (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link?.href || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      // Other sites go through onUnload; the same page keeps its state.
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      const leave = await confirm({
        title: "Değişiklikler Kaydedilmedi",
        description: "Bu sayfadan çıkarsanız yaptığınız değişiklikler kaybolur.",
        confirmLabel: "Kaydetmeden Çık",
      });
      if (leave) router.push(url.pathname + url.search + url.hash);
    };

    window.addEventListener("beforeunload", onUnload);
    // On window in the capture phase, so it runs before Next's <Link>.
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [hasChanges, confirm, router]);
}
