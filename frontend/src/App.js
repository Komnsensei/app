import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Landing from "@/pages/Landing";
import ChatPage from "@/pages/ChatPage";
import Suite from "@/pages/Suite";

function App() {
  return (
    <div className="App">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            border: "3px solid #000",
            borderRadius: 0,
            background: "#FFD200",
            color: "#000",
            fontFamily: "JetBrains Mono",
            fontWeight: 700,
            boxShadow: "5px 5px 0 0 #000",
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/suite" element={<Suite />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
