import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { ToastViewport } from "./components/ToastViewport";
import { ProtectedLayout } from "./layouts/ProtectedLayout";
import { LoginPage } from "./pages/LoginPage";
import { bindApiAuthStore } from "./services/api";
import { useAuthStore } from "./store/authStore";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          return false;
        }

        return failureCount < 2;
      }
    }
  }
});
bindApiAuthStore(useAuthStore.getState);

export default function App() {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/*" element={<ProtectedLayout />} />
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}
