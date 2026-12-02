import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import TrackDataOrder from "./TrackDataOrder";

const mockAuthFetch = jest.fn();
const mockTrackRequest = jest.fn();
const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock("../../hooks/useTheme", () => ({
  useTheme: () => ({
    colors: {
      border: "#d7dce2",
      btnBg: "#331a5c",
      btnText: "#ffffff",
      error: "#dc2626",
      heading: "#111827",
      mainBg: "#f8fafc",
      raisedBg: "#ffffff",
      secondaryText: "#64748b",
      shadow: "rgba(0,0,0,.08)",
      subtleBg: "#f1f5f9",
      text: "#1f2937",
      warning: "#d97706",
    },
  }),
}));

jest.mock("../../providers/AuthProvider", () => ({
  useAuth: () => ({ authFetch: mockAuthFetch }),
}));

const renderTracker = () => render(<TrackDataOrder />);

describe("TrackDataOrder", () => {
  beforeEach(() => {
    mockTrackRequest.mockReset();
    mockAuthFetch.mockClear();
    mockAuthFetch.mockImplementation((path, options) => (
      path === "/data/delivery-stats/"
        ? Promise.resolve({
            ok: true,
            json: async () => ({ status: "success", data: [], as_of: "2026-11-24T10:02:00Z" }),
          })
        : mockTrackRequest(path, options)
    ));
    mockNavigate.mockReset();
  });

  test("tracks a recent order with the public recipient endpoint", async () => {
    mockTrackRequest.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "success",
        message: "The latest order status was retrieved.",
        data: {
          reference: "ABC12345",
          network: "MTN",
          package_size_gb: "2.00",
          recipient_phone: "024****456",
          payment_status: "COMPLETED",
          payment_status_display: "Completed",
          status: "DELIVERED",
          status_display: "Delivered",
          created_at: "2026-11-24T10:00:00Z",
          updated_at: "2026-11-24T10:02:00Z",
        },
        tracking: {
          source: "provider",
          provider_called: true,
          live_refresh_failed: false,
        },
      }),
    });

    renderTracker();
    fireEvent.change(screen.getByLabelText("Recipient phone number"), {
      target: { value: "+233244123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Track order" }));

    await screen.findByRole("heading", { name: "Delivered" });
    expect(screen.getByRole("heading", { name: "Live delivery speeds" })).toBeInTheDocument();
    expect(screen.getByText("Live update")).toBeInTheDocument();
    expect(screen.getByText("#ABC12345")).toBeInTheDocument();
    expect(mockAuthFetch).toHaveBeenCalledWith("/data/orders/track-recent/", {
      method: "POST",
      auth: false,
      body: { recipient_phone: "0244123456" },
    });
  });

  test("renders all five DataSite orders and labels a failed live lookup as saved", async () => {
    const states = ["Delivered", "Waiting", "Unverified", "Refunded by provider", "Pending"];
    const orders = states.map((label, index) => ({
      data: {
        reference: `ORDER00${index}`,
        network: "MTN",
        package_size_gb: "1.00",
        recipient_phone: "024****456",
        payment_status_display: index === 4 ? "Pending" : "Paid",
        status_display: label,
        created_at: "2026-11-24T10:00:00Z",
      },
      tracking: { source: index === 1 ? "database" : "provider", live_refresh_failed: index === 1 },
    }));
    mockTrackRequest.mockResolvedValue({
      ok: true,
      json: async () => ({ status: "success", ...orders[0], orders }),
    });
    renderTracker();
    fireEvent.change(screen.getByLabelText("Recipient phone number"), { target: { value: "0244123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Track order" }));

    expect(await screen.findAllByText("Payment status")).toHaveLength(5);
    states.forEach((label) => expect(screen.getByRole("heading", { name: label })).toBeInTheDocument());
    expect(screen.getAllByText("Paid")).toHaveLength(4);
    expect(screen.getByText(/last status saved by this store/i)).toBeInTheDocument();
    expect(screen.queryByText(/azoemart/i)).not.toBeInTheDocument();
    expect(mockTrackRequest).toHaveBeenCalledTimes(1);
  });

  test("shows a clear message when no matching order exists", async () => {
    mockTrackRequest.mockResolvedValue({
      ok: false,
      json: async () => ({
        status: "error",
        message: "No orders were found for this number on this store.",
      }),
    });

    renderTracker();
    fireEvent.change(screen.getByLabelText("Recipient phone number"), {
      target: { value: "0244123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Track order" }));

    expect(
      await screen.findByText(
        "No orders were found for this number on this store."
      )
    ).toBeInTheDocument();
  });

  test("validates the phone number before making a request", async () => {
    renderTracker();
    fireEvent.change(screen.getByLabelText("Recipient phone number"), {
      target: { value: "1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Track order" }));

    expect(
      screen.getByText("Enter a valid 10-digit Ghana phone number.")
    ).toBeInTheDocument();
    await screen.findByText("No confirmed deliveries yet");
    expect(mockTrackRequest).not.toHaveBeenCalled();
  });
});
