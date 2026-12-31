"use client";

export default function EnvCheck() {
  return <p>{process.env.NEXT_PUBLIC_DEMO} / {process.env.DEMO_SECRET}</p>
}