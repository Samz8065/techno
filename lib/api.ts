import { auth } from "@clerk/nextjs/server";
import axios from "axios";

export async function getApiClient() {
  const token = await (await auth()).getToken({ template: "default" });

  if (!process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is missing. Set it in your .env file.");
  }

  if (!token) {
    throw new Error("Auth token not found — user probably isn't logged in.");
  }

  return axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
}
