import { describe, expect, it } from "vitest";
import { singular } from "./units";

describe("singular", () => {
  it("handles common unit words", () => {
    expect(singular("boxes")).toBe("box");
    expect(singular("pieces")).toBe("piece");
    expect(singular("batches")).toBe("batch");
    expect(singular("units")).toBe("unit");
    expect(singular("bags")).toBe("bag");
    expect(singular("kg")).toBe("kg");
    expect(singular("litres")).toBe("litre");
    expect(singular("dozen")).toBe("dozen");
    expect(singular("pcs")).toBe("pc");
  });
});
