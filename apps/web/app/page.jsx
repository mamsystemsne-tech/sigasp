import { AuthGate } from "../components/auth/AuthGate.jsx";
import { ReceiptWorkspace } from "../components/procurement/ReceiptWorkspace.jsx";

export default function HomePage() {
  return (
    <AuthGate>
      <ReceiptWorkspace />
    </AuthGate>
  );
}
