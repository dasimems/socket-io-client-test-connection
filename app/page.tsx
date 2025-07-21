"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { io, Socket } from "socket.io-client";

interface LogEntry {
  timestamp: string;
  message: string;
}

const axiosInstance = axios.create({
  baseURL: "http://localhost:3333/v1"
});

export default function SocketPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [event, setEvent] = useState("");
  const [socketUrl, setSocketUrl] = useState("");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messageToSend, setMessageToSend] = useState("");
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollToEnd = useCallback(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTo({
        top: logContainerRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, []);

  const stringifyText: <T = unknown>(data: T) => void = (data) => {
    return JSON.stringify(data, null, 2);
  };

  const log = (msg: string) => {
    setLogs((prev) => [
      ...prev,
      { timestamp: new Date().toLocaleTimeString(), message: msg }
    ]);
  };

  const handleLogin = async () => {
    try {
      const res = await axiosInstance.post("/auth/login/user", {
        email,
        password
      });
      const token = res?.data?.data?.accessToken;
      setToken(token);
      log(`Login successful: ${stringifyText(res.data)}`);
      const userRes = await axiosInstance.get("/user", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      log(`User Details: ${stringifyText(userRes.data)}`);
    } catch (err: any) {
      console.log(err?.response);
      log(
        `Login failed: ${
          err.response?.data?.message || err.message
        } response: ${stringifyText(err?.response?.data)}`
      );
    }
  };

  const handleSocketConnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const newSocket = io(socketUrl, {
      extraHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    newSocket.on("connect", () => {
      log(`Socket connected with ${newSocket?.id}`);
    });

    newSocket.on("disconnect", () => {
      log(`${newSocket?.id} Socket disconnected`);
    });

    newSocket.onAny((event, data) => {
      log(`Received [${event}]: ${stringifyText(data)}`);
    });

    socketRef.current = newSocket;
    setSocket(newSocket);
  };

  const handleSendEvent = () => {
    if (!socketRef.current || !messageToSend.trim()) {
      return;
    }
    try {
      const messageContent = JSON.parse(messageToSend);
      socketRef.current.emit(event, messageContent);
      log(`Sent ${event}: ${messageToSend}`);
    } catch (error) {
      alert(`Error sending message. Reason: ${error?.message}`);
    }
  };

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    scrollToEnd();
  }, [logs, scrollToEnd]);

  return (
    <div className="flex-row flex  px-4 gap-6 justify-center py-10">
      <main className="w-full max-w-2xl space-y-8">
        <h1 className="text-3xl font-bold text-center">
          WebSocket & Login Demo
        </h1>

        {/* Login Form */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Login</h2>
          <input
            type="email"
            placeholder="Email"
            className="w-full px-4 py-2 border rounded"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            className="w-full px-4 py-2 border rounded"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            onClick={handleLogin}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Login
          </button>
        </section>

        {token && (
          <>
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">Connect to WebSocket</h2>
              <input
                type="text"
                placeholder="Socket Server URL (e.g., http://localhost:3001)"
                className="w-full px-4 py-2 border rounded"
                value={socketUrl}
                onChange={(e) => setSocketUrl(e.target.value)}
              />
              <button
                onClick={handleSocketConnect}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Connect
              </button>
            </section>

            {/* Send Message */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">Send Event</h2>
              <input
                placeholder="event"
                type="text"
                className="w-full px-4 py-2 border rounded"
                value={event}
                onChange={(e) => {
                  setEvent(e.target.value);
                }}
              />
              <textarea
                placeholder="Data here..."
                className="w-full px-4 py-2 border rounded h-60"
                value={messageToSend}
                onChange={(e) => setMessageToSend(e.target.value)}
              />
              <button
                onClick={handleSendEvent}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              >
                Send
              </button>
            </section>
            {/* Connect to Socket */}
          </>
        )}
      </main>

      {/* Logs */}
      <section className="space-y-4 w-2xl h-[calc(100vh-5rem)] flex flex-col">
        <div className="flex items-center gap-10 justify-between">
          <h2 className="text-xl font-semibold">Event Logs</h2>
          <button
            onClick={() => {
              setLogs([]);
            }}
            className="p-1 px-5 rounded-md bg-amber-700 text-white"
          >
            Clear
          </button>
        </div>
        <div
          ref={logContainerRef}
          className="flex-1 overflow-y-auto p-4 rounded-xl bg-white/10 text-sm text-white"
        >
          {logs.map((log, idx) => (
            <div key={idx} className="mb-5 flex items-start gap-6">
              <div className="text-gray-400">{log.timestamp}</div> —{" "}
              <pre className="text-white whitespace-pre-wrap break-words">
                {log.message}
              </pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
