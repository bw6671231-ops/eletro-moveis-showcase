import { describe, expect, it } from "vitest";

import { customerSchema, validCPF } from "@/lib/store-schemas";

const complete = {
  name: "Bruno Wesley Bessa de Farias",
  cpf: "529.982.247-25",
  phone: "(84) 99999-0000",
  street: "Rua das Flores",
  number: "120",
  district: "Centro",
  city: "Várzea",
  state: "RN",
  zip: "59000-000",
  complement: "",
  consent: true,
};

describe("Cadastro do cliente", () => {
  it("aceita um CPF válido e guarda só os dígitos", () => {
    const result = customerSchema.safeParse(complete);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cpf).toBe("52998224725");
      expect(result.data.phone).toBe("84999990000");
      expect(result.data.zip).toBe("59000000");
    }
  });

  it("rejeita CPF com dígito verificador errado", () => {
    expect(validCPF("52998224724")).toBe(false);
    expect(customerSchema.safeParse({ ...complete, cpf: "529.982.247-24" }).success).toBe(false);
  });

  it("rejeita CPF repetido e CPF incompleto", () => {
    expect(validCPF("11111111111")).toBe(false);
    expect(validCPF("5299822472")).toBe(false);
  });

  it("exige nome e sobrenome", () => {
    expect(customerSchema.safeParse({ ...complete, name: "Bruno" }).success).toBe(false);
  });

  it("exige autorização de uso dos dados", () => {
    expect(customerSchema.safeParse({ ...complete, consent: false }).success).toBe(false);
  });

  it("rejeita UF fora do Brasil e CEP incompleto", () => {
    expect(customerSchema.safeParse({ ...complete, state: "XX" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...complete, zip: "59000" }).success).toBe(false);
  });
});
