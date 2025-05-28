"use client";
import { useState } from "react";
import { generate } from "./lib/mcp";

export default function Home() {
  const [prompt, setPrompt] = useState(
    "Cual es el clima de leon en españa el 2025-06-01?"
  );
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResponse("");
    const response = await generate(prompt);
    setResponse(response);
    setLoading(false);
  };
  return (
    <div className="mt-10">
      <h1 className="text-2xl font-bold text-center">Gemini MCP Host</h1>

      <div className=" gap-4 flex items-center justify-center">
        <div>
          <pre className="text-md text-gray-500 bg-gray-100 p-4 rounded">
            {`import { GoogleGenAI } from '@google/genai';
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey });
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const mcpServer = new StdioClientTransport({
    command: "npx",
    args: ["-y", "@philschmid/weather-mcp"]
});


const client = new Client(
    {
        name: "example-client",
        version: "1.0.0"
    }
);

client.connect(mcpServer);

const mcpTools = await client.listTools();
// se omite codigo por claridad            

const response = await ai.models.generateContent({
            model: "gemini-2.0-flash",
            contents: prompt,
            config: {
                tools: [{
                    functionDeclarations: tools
                }],
            }
        });
// se omite codigo por claridad
const result = await client.callTool({ name: functionCall.name, arguments: functionCall.args });
`}
          </pre>
        </div>
        <div className="w-full max-w-xl flex flex-col items-center justify-center gap-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl flex flex-col gap-4"
          >
            <textarea
              className="w-full p-3 border rounded resize-y min-h-[120px] text-base"
              placeholder="Escribe tu prompt para Gemini..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
            <button
              type="submit"
              className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? "Consultando..." : "Enviar a Gemini"}
            </button>
          </form>
          <div>
            <span className="mr-2">{response.type}</span>
            <span className="mr-2">{response.functionCall}</span>
            <span>{JSON.stringify(response.args)}</span>
          </div>
          <div className="w-full max-w-xl mt-4 p-4 bg-gray-100 rounded min-h-[60px] text-base whitespace-pre-wrap">
            {response.result}
          </div>
        </div>
      </div>
    </div>
  );
}
