use wasm_bindgen::prelude::*;

const LIMITS: craft_dwg::Limits = craft_dwg::Limits {
    max_dwg_bytes: 32 << 20,
    max_dxf_bytes: 128 << 20,
};

#[wasm_bindgen]
pub struct Drawing {
    data: Vec<u8>,
    notes: String,
}

#[wasm_bindgen]
impl Drawing {
    pub fn notes(&self) -> String { self.notes.clone() }
    pub fn bytes(self) -> Vec<u8> { self.data }
}

#[wasm_bindgen]
pub fn open_dwg(input: &[u8]) -> Result<Drawing, String> {
    if !craft_dwg::is_dwg(input) {
        return Err("This file does not have a DWG header.".into());
    }
    let (data, notes) = craft_dwg::dwg_to_dxf_noted(input, LIMITS)?;
    if data.is_empty() || data.len() > LIMITS.max_dxf_bytes {
        return Err("The converted drawing is empty or above 128 MiB.".into());
    }
    Ok(Drawing { data, notes: notes.join("\n") })
}

#[wasm_bindgen]
pub fn save_dwg(input: &[u8], version: &str) -> Result<Drawing, String> {
    if input.is_empty() || input.len() > LIMITS.max_dxf_bytes {
        return Err("DWG export requires a drawing up to 128 MiB.".into());
    }
    if !matches!(version, "AC1032" | "AC1027" | "AC1024") {
        return Err("Select a supported DWG version.".into());
    }
    let (data, omitted) = craft_dwg::dxf_to_dwg_noted(input, version)?;
    if !data.starts_with(version.as_bytes()) || data.len() <= 6 {
        return Err("The DWG writer produced an invalid header.".into());
    }
    if data.len() > LIMITS.max_dwg_bytes {
        return Err("This DWG exceeds 32 MiB. Save DXF instead.".into());
    }
    let notes = omitted.iter().filter(|(_, n)| **n > 0)
        .map(|(name, n)| format!("Omitted {n} × {name}"))
        .collect::<Vec<_>>().join("\n");
    Ok(Drawing { data, notes })
}

