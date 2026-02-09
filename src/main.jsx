import ReactDOM from "react-dom/client";
import "./index.css";
import AppRouter from "./app/AppRouter";
import { AuthProvider } from "./lib/authContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <AppRouter />
  </AuthProvider>
);
