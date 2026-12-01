import React from "react";
import { BadgeCheck, ShieldCheck, Truck } from "lucide-react";

export default function BenefitsStrip() {
  return (
    <section className="value-strip">
      <div>
        <span className="value-icon">
          <Truck size={19} />
        </span>
        <span>
          <strong>A little more, delivered</strong>
          <small>Free shipping over ₹1,499</small>
        </span>
      </div>
      <div>
        <span className="value-icon">
          <BadgeCheck size={19} />
        </span>
        <span>
          <strong>Good things, made well</strong>
          <small>Independent labels we believe in</small>
        </span>
      </div>
      <div>
        <span className="value-icon">
          <ShieldCheck size={19} />
        </span>
        <span>
          <strong>Checkout, your way</strong>
          <small>Cash on delivery and verified online payments</small>
        </span>
      </div>
    </section>
  );
}
