import { useMarketplaceUiState } from "./useMarketplaceUiState.js";
import { useCatalogController } from "./useCatalogController.js";
import { useAccountController } from "./useAccountController.js";
import { useCommerceActions } from "./useCommerceActions.js";

export function useMarketplaceController() {
  const ui = useMarketplaceUiState();
  const account = useAccountController(ui);
  const catalog = useCatalogController({
    ...ui,
    user: account.user,
    token: account.token,
  });
  const commerce = useCommerceActions(ui, catalog, account);

  return { ...ui, ...catalog, ...account, ...commerce };
}
