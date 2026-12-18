import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { createLocalApi } from "./api/local";
import { createQueryClient } from "./lib/query-client";
import { createAppRouter } from "./lib/router";
import "./index.css";

const queryClient = createQueryClient();
const router = createAppRouter({ api: createLocalApi(), queryClient });

const rootElement = document.getElementById("root");

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
