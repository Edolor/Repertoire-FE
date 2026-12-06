import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError, AxiosHeaders } from "axios";

// Records calls; the reply is set per test. A plain function (not a spy)
// returns the promise so the form's own handler is the only one on it.
const sent: unknown[] = [];
let reply: () => Promise<unknown> = () => Promise.resolve({ success: true });
const failWith = (err: unknown) => () => Promise.reject(err);
vi.mock("@/lib/queries", () => ({
  createMessage: (p: unknown) => {
    sent.push(p);
    return reply();
  },
  fetchAbout: vi.fn(),
}));

import { ContactForm } from "@/components/interactive/ContactForm";

const apiError = (status: number, data: unknown) =>
  new AxiosError("Request failed", String(status), undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

function fillAndSend(name = "Ana Ruiz") {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <ContactForm />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(/name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText(/message|problem|what/i), {
    target: { value: "We need an agent that reads contracts." },
  });
  fireEvent.click(screen.getByRole("button", { name: /send/i }));
}

describe("ContactForm", () => {
  let umamiTrack: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sent.length = 0;
    reply = () => Promise.resolve({ success: true });
    umamiTrack = vi.fn();
    vi.stubGlobal("umami", { track: umamiTrack });
  });

  it("counts contact-sent once the server accepts, with nothing the visitor typed", async () => {
    fillAndSend();
    expect(await screen.findByText(/message sent/)).toBeTruthy();
    expect(umamiTrack).toHaveBeenCalledTimes(1);
    expect(umamiTrack.mock.calls[0]).toEqual(["contact-sent"]);
  });

  it("does not count contact-sent when the server rejects the message", async () => {
    reply = failWith(apiError(400, { detail: "Bad request." }));
    fillAndSend();
    await screen.findByRole("alert");
    expect(umamiTrack).not.toHaveBeenCalled();
  });

  it("does not count contact-sent when the request fails outright", async () => {
    reply = failWith(new Error("Network Error"));
    fillAndSend();
    await screen.findByRole("alert");
    expect(umamiTrack).not.toHaveBeenCalled();
  });

  it("does not count contact-sent while the request is still in flight", async () => {
    reply = () => new Promise(() => {});
    fillAndSend();
    await waitFor(() => expect(sent).toHaveLength(1));
    expect((await screen.findAllByText("sending…")).length).toBeGreaterThan(0);
    expect(umamiTrack).not.toHaveBeenCalled();
  });

  it("still sends when Umami is not on the page", async () => {
    vi.stubGlobal("umami", undefined);
    fillAndSend();
    expect(await screen.findByText(/message sent/)).toBeTruthy();
  });

  it("sends the three fields to the API", async () => {
    fillAndSend();
    await waitFor(() =>
      expect(sent).toContainEqual({
        name: "Ana Ruiz",
        email: "ana@example.com",
        message: "We need an agent that reads contracts.",
      }),
    );
  });

  it("shows the API's reason under the field it rejected", async () => {
    reply = failWith(apiError(400, { name: ["Please enter just your name."] }));
    fillAndSend("Spam Bot");
    expect(await screen.findByText("Please enter just your name.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("falls back to the plain message for a 400 with no field reason", async () => {
    reply = failWith(apiError(400, { detail: "Bad request." }));
    fillAndSend();
    expect((await screen.findByRole("alert")).textContent).toMatch(/didn't go through/);
  });

  it("says when the daily limit is reached", async () => {
    reply = failWith(apiError(429, { detail: "Request was throttled." }));
    fillAndSend();
    expect((await screen.findByRole("alert")).textContent).toMatch(/limit for today/);
  });

  it("falls back to a plain failure message", async () => {
    reply = failWith(new Error("Network Error"));
    fillAndSend();
    expect((await screen.findByRole("alert")).textContent).toMatch(/didn't go through/);
  });

  it("blocks a name longer than the API accepts before sending", async () => {
    fillAndSend("x".repeat(101));
    expect(await screen.findByText("Just your name, please")).toBeTruthy();
    expect(sent).toHaveLength(0);
  });
});
