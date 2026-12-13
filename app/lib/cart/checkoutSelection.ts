const STORAGE_KEY = "goenakan_checkout_selection";

interface CheckoutSelection {
  scope: string;
  ids: string[];
}

export function saveCheckoutSelection(scope: string, ids: (string | number)[]) {
  const selection: CheckoutSelection = {
    scope,
    ids: [...new Set(ids.map(String))],
  };

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
}

export function readCheckoutSelection(scope: string): string[] | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);

    if (!raw) return null;

    const data = JSON.parse(raw) as CheckoutSelection;

    if (
      data.scope !== scope ||
      !Array.isArray(data.ids) ||
      !data.ids.every((id) => typeof id === "string" && id.length > 0)
    ) {
      return null;
    }

    return [...new Set(data.ids)];
  } catch {
    return null;
  }
}

export function clearCheckoutSelection() {
  sessionStorage.removeItem(STORAGE_KEY);
}
