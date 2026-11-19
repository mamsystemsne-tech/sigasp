export function IconBase({ children, className = '', ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} {...props}>
      {children}
    </svg>
  );
}

export function IconPurchase(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M4 7h16" strokeLinecap="round" />
      <path d="M7 7V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v2" strokeLinecap="round" />
      <path d="M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12" strokeLinecap="round" />
      <path d="M9 11h6" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconWarehouse(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M4 10 12 4l8 6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10v8h12v-8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 18v-4h4v4" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}

export function IconPharmacy(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <rect x="4" y="5" width="16" height="14" rx="3" />
      <path d="M9 10h6" strokeLinecap="round" />
      <path d="M12 7v6" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconFinance(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M5 18V8" strokeLinecap="round" />
      <path d="M12 18V4" strokeLinecap="round" />
      <path d="M19 18v-7" strokeLinecap="round" />
      <path d="M3 18h18" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconAccounting(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M6 5h12" strokeLinecap="round" />
      <path d="M8 5v14" strokeLinecap="round" />
      <path d="M16 5v14" strokeLinecap="round" />
      <path d="M6 19h12" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconDonor(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M12 20s-6-3.8-6-10a4 4 0 0 1 7-2.3A4 4 0 0 1 18 10c0 6.2-6 10-6 10Z" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}

export function IconCompliance(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="m8 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 3 5 6v5c0 4.2 2.7 7.9 7 9 4.3-1.1 7-4.8 7-9V6l-7-3Z" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}

export function IconAudit(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M4 7h16" strokeLinecap="round" />
      <path d="M7 7v10" strokeLinecap="round" />
      <path d="M12 7v10" strokeLinecap="round" />
      <path d="M17 7v10" strokeLinecap="round" />
      <path d="M4 17h16" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconWorkflow(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M7 7h10" strokeLinecap="round" />
      <path d="M7 17h10" strokeLinecap="round" />
      <path d="M10 7v10" strokeLinecap="round" />
      <path d="M14 7v10" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconDashboard(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="5" rx="2" />
      <rect x="13" y="11" width="7" height="9" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
    </IconBase>
  );
}

export function IconCrm(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M16 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
      <path d="M3 20a5 5 0 0 1 10 0" strokeLinecap="round" />
      <path d="M13 18a4 4 0 0 1 8 0" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconSales(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M5 6h14l-1.2 8.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 6Z" strokeLinejoin="round" />
      <path d="M8 6a4 4 0 0 1 8 0" strokeLinecap="round" />
      <path d="M9 20h.01M16 20h.01" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconInvoice(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M7 3h8l3 3v15l-3-1.5-3 1.5-3-1.5L6 21V4a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M9 9h6M9 13h6M9 17h3" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconCash(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <rect x="4" y="6" width="16" height="12" rx="3" />
      <path d="M8 12h.01M16 12h.01" strokeLinecap="round" />
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    </IconBase>
  );
}

export function IconProgram(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M5 19V5a1 1 0 0 1 1-1h8l5 5v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z" strokeLinejoin="round" />
      <path d="M14 4v5h5" strokeLinejoin="round" />
      <path d="M8 14h8M8 17h5" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconAnalytics(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M4 19V5" strokeLinecap="round" />
      <path d="M4 19h16" strokeLinecap="round" />
      <path d="m7 15 3-4 3 2 4-7" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}

export function IconNotification(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M18 10a6 6 0 1 0-12 0c0 7-2 7-2 7h16s-2 0-2-7Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 20a2 2 0 0 0 4 0" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconReport(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M14 3v5h5" strokeLinecap="round" />
      <path d="M9 12h6M9 16h6" strokeLinecap="round" />
    </IconBase>
  );
}

export function IconUsers(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M3 21c0-3 2.5-5 6-5s6 2 6 5" strokeLinejoin="round" />
      <path d="M13 16c0-3 2.5-5 6-5s6 2 6 5" strokeLinejoin="round" />
    </IconBase>
  );
}

export function IconDelivery(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <rect x="3" y="8" width="14" height="10" rx="2" />
      <path d="M17 12h4l-1.5 4.5H18" strokeLinecap="round" />
      <path d="M6 14h2M6 18h2" strokeLinecap="round" />
      <path d="M7 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
    </IconBase>
  );
}

export function IconBudget(props) {
  return (
    <IconBase className="h-5 w-5" {...props}>
      <path d="M5 5h14v14H5z" strokeLinejoin="round" />
      <path d="M8 9h8M8 15h8" strokeLinecap="round" />
      <path d="M12 11v4" strokeLinecap="round" />
    </IconBase>
  );
}
