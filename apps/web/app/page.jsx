import { AuthGate } from "../components/auth/AuthGate.jsx";
import { ReceiptWorkspace } from "../components/procurement/ReceiptWorkspace.jsx";
import { StockWorkspace } from "../components/stock/StockWorkspace.jsx";
import { TransfersWorkspace } from "../components/transfers/TransfersWorkspace.jsx";
import { WorkflowWorkspace } from "../components/workflow/WorkflowWorkspace.jsx";
import { LotsWorkspace } from "../components/lots/LotsWorkspace.jsx";
import { FinanceWorkspace } from "../components/finance/FinanceWorkspace.jsx";
import { OfflineWorkspace } from "../components/offline/OfflineWorkspace.jsx";
import { SupplierInvoicesWorkspace } from "../components/procurement/SupplierInvoicesWorkspace.jsx";
import { PurchaseRequestsWorkspace } from "../components/procurement/PurchaseRequestsWorkspace.jsx";
import { SuppliersWorkspace } from "../components/procurement/SuppliersWorkspace.jsx";
import { ApiKeysWorkspace } from "../components/auth/ApiKeysWorkspace.jsx";
import { MfaPolicyWorkspace } from "../components/auth/MfaPolicyWorkspace.jsx";
import { MfaRecoveryRequestsWorkspace } from "../components/auth/MfaRecoveryRequestsWorkspace.jsx";
import { CurrentAccessWorkspace } from "../components/auth/CurrentAccessWorkspace.jsx";
import { ServiceHealthWorkspace } from "../components/system/ServiceHealthWorkspace.jsx";
import { UserProvisioningWorkspace } from "../components/auth/UserProvisioningWorkspace.jsx";
import { UserDirectoryWorkspace } from "../components/auth/UserDirectoryWorkspace.jsx";

export default function HomePage() {
  return (
    <AuthGate>
      <>
        <ReceiptWorkspace />
        <StockWorkspace />
        <TransfersWorkspace />
        <WorkflowWorkspace />
        <LotsWorkspace />
        <FinanceWorkspace />
        <OfflineWorkspace />
        <SuppliersWorkspace />
        <PurchaseRequestsWorkspace />
        <SupplierInvoicesWorkspace />
        <MfaPolicyWorkspace />
        <MfaRecoveryRequestsWorkspace />
        <ApiKeysWorkspace />
        <CurrentAccessWorkspace />
        <UserProvisioningWorkspace />
        <UserDirectoryWorkspace />
        <ServiceHealthWorkspace />
      </>
    </AuthGate>
  );
}
