import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import InsuranceForm, { buildInsuranceFormData } from "./InsuranceForm";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const api = vi.hoisted(() => ({ submitSellBike: vi.fn() }));
vi.mock("@/services/sellBikeService", () => api);
import { toast } from "sonner";

const pdf = new File(["x"], "doc.pdf", { type: "application/pdf" });
const vals = { brand: " Honda ", model: "Activa", year: "2022", exShowroom: "95000", registrationNo: "KA01AB1234" };

beforeEach(() => vi.clearAllMocks());

describe("buildInsuranceFormData", () => {
  it("builds used payload with rc_card", () => {
    const fd = buildInsuranceFormData("existing", vals, pdf);
    expect(fd.get("vehicle_type")).toBe("existing");
    expect(fd.get("brand")).toBe("Honda");
    expect(fd.get("registration_no")).toBe("KA01AB1234");
    expect(fd.get("rc_card")).toBeInstanceOf(File);
    expect(fd.has("invoice")).toBe(false);
    expect(fd.has("ex_showroom")).toBe(false);
  });
  it("builds new payload with invoice and price", () => {
    const fd = buildInsuranceFormData("new", vals, pdf);
    expect(fd.get("ex_showroom")).toBe("95000");
    expect(fd.get("invoice")).toBeInstanceOf(File);
    expect(fd.has("rc_card")).toBe(false);
    expect(fd.has("registration_no")).toBe(false);
  });
  it("rejects bad year, missing file, oversize file", () => {
    expect(() => buildInsuranceFormData("new", { ...vals, year: "1800" }, pdf)).toThrow(/year/);
    expect(() => buildInsuranceFormData("new", vals, null)).toThrow(/invoice/);
    const big = new File(["x"], "b.pdf");
    Object.defineProperty(big, "size", { value: 11 * 1024 * 1024 });
    expect(() => buildInsuranceFormData("new", vals, big)).toThrow(/10 MB/);
  });
});

describe("InsuranceForm", () => {
  it("switches fields between used and new", () => {
    render(<InsuranceForm />);
    expect(screen.getByLabelText("Registration number")).toBeDefined();
    expect(screen.getByLabelText("RC card")).toBeDefined();
    expect(screen.queryByLabelText(/Ex-showroom/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New bike" }));
    expect(screen.getByLabelText(/Ex-showroom/)).toBeDefined();
    expect(screen.getByLabelText("Invoice")).toBeDefined();
    expect(screen.queryByLabelText("Registration number")).toBeNull();
  });

  it("submits, toasts and resets", async () => {
    api.submitSellBike.mockResolvedValue({});
    render(<InsuranceForm />);
    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: "Honda" } });
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "Activa" } });
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2022" } });
    fireEvent.change(screen.getByLabelText("Registration number"), { target: { value: "ka01ab1234" } });
    fireEvent.change(screen.getByLabelText("RC card"), { target: { files: [pdf] } });
    fireEvent.submit(screen.getByRole("form", { name: "Insurance quote request" }));
    await waitFor(() => expect(api.submitSellBike).toHaveBeenCalledTimes(1));
    const fd = api.submitSellBike.mock.calls[0][0] as FormData;
    expect(fd.get("registration_no")).toBe("KA01AB1234");
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect((screen.getByLabelText("Brand") as HTMLInputElement).value).toBe("");
  });

  it("shows server error in toast", async () => {
    api.submitSellBike.mockRejectedValue(new Error("Too many requests."));
    render(<InsuranceForm />);
    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: "Honda" } });
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "Activa" } });
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2022" } });
    fireEvent.change(screen.getByLabelText("Registration number"), { target: { value: "KA01" } });
    fireEvent.change(screen.getByLabelText("RC card"), { target: { files: [pdf] } });
    fireEvent.submit(screen.getByRole("form", { name: "Insurance quote request" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too many requests."));
  });
});
