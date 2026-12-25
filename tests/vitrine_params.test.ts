import { describe, expect, it } from "vitest";
import { emptyVitrineState } from "@/lib/vitrine";
import { VITRINE_PARAMS } from "@/lib/vitrine_params";

describe("VITRINE_PARAMS", () => {
  it("couvre tout l'état de la vitrine : un paramètre oublié serait indexé en double", () => {
    expect([...VITRINE_PARAMS].sort()).toEqual(Object.keys(emptyVitrineState()).sort());
  });
});
