import React from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function Toast() {
  const { toast } = useMarketplace();
  return toast ? (
    <div className="toast" role="status">
      <CheckCircle2 size={17} />
      {toast}
    </div>
  ) : null;
}
