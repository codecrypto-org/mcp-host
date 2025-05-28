"use server";
import { GoogleGenAI } from '@google/genai';
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey });
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const mcpServerWeather = new StdioClientTransport({
    command: "npx",
    args: ["-y", "@philschmid/weather-mcp"]
});


const mcpServerPostgres = new StdioClientTransport({
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-postgres", "postgresql://postgres:postgres@localhost/northwind"]
});


const clientWeather = new Client(
    {
        name: "weather-client",
        version: "1.0.0"
    }
);

const clientPostgres = new Client(
    {
        name: "postgres-client",
        version: "1.0.0"
    }
);

clientWeather.connect(mcpServerWeather);
clientPostgres.connect(mcpServerPostgres);

const mcpToolsWeather = await clientWeather.listTools();
const mcpToolsPostgres = await clientPostgres.listTools();

const toolsWeather = mcpToolsWeather.tools.map((tool) => {
    const parameters = Object.fromEntries(
        Object.entries(tool.inputSchema).filter(([key]) => !["additionalProperties", "$schema"].includes(key))
    );
    return {
        name: tool.name,
        description: tool.description,
        parameters: parameters
    };
});

const toolsPostgres = mcpToolsPostgres.tools.map((tool) => {
    const parameters = Object.fromEntries(
        Object.entries(tool.inputSchema).filter(([key]) => !["additionalProperties", "$schema"].includes(key))
    );
    return {
        name: tool.name,
        description: tool.description,
        parameters: parameters
    };
});

export async function generate(prompt: string) {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash",
            contents: prompt,
            config: {
                tools: [{
                    functionDeclarations: [...toolsWeather, ...toolsPostgres]
                }],
            }
        });
        console.log("response", response.text);

        if (response.functionCalls && response.functionCalls.length > 0) {
            const functionCall = response.functionCalls[0]; // Assuming one function call
            console.log(`Function to call: ${functionCall.name}`);
            console.log(`Arguments: ${JSON.stringify(functionCall.args)}`);
            // Call the MCP server with the predicted tool
            if (functionCall.name === "query") {
                const result = await clientPostgres.callTool({ name: functionCall.name, arguments: functionCall.args });
                return({result: result.content[0].text, type: "postgres", functionCall: functionCall.name, args: functionCall.args});
            } else if (functionCall.name === "get_weather_forecast") {
                const result = await clientWeather.callTool({ name: functionCall.name, arguments: functionCall.args });
                return({result: JSON.stringify(result.content[0].text, 4,null), type: "weather", functionCall: functionCall.name, args: functionCall.args});
            }
            return({result: JSON.stringify(result.content[0].text), type: "", functionCall: "", args: ""});
        } else {
            
            return({result: response.text, type: "", functionCall: "", args: ""});
        }


        return response.text || "No response";
    } catch (err) {
        return "Error: " + (err as Error).message;
    }
}