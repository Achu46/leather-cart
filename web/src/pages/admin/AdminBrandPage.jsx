import { useRef, useState } from "react";
import { Upload, Loader2, Palette, Eye, Check, RotateCcw } from "lucide-react";
import { useBrand } from "../../state/BrandContext";

const PRESET_COLORS = [
  { label: "Leather Brown", primary: "#885d2f", secondary: "#4b311b" },
  { label: "Midnight Blue", primary: "#2563eb", secondary: "#1e3a8a" },
  { label: "Forest Green", primary: "#16a34a", secondary: "#14532d" },
  { label: "Royal Purple", primary: "#7c3aed", secondary: "#4c1d95" },
  { label: "Deep Red", primary: "#dc2626", secondary: "#7f1d1d" },
  { label: "Slate Gray", primary: "#475569", secondary: "#1e293b" },
  { label: "Rose Gold", primary: "#be185d", secondary: "#831843" },
  { label: "Teal", primary: "#0f766e", secondary: "#134e4a" }
];

function ColorSwatch({ color, label, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`group relative flex h-10 w-10 items-center justify-center rounded-xl border-2 transition ${
        active ? "border-white scale-110 shadow-lg" : "border-transparent hover:scale-105"
      }`}
      style={{ background: color }}
    >
      {active && <Check className="h-4 w-4 text-white drop-shadow" />}
    </button>
  );
}

function LivePreview({ primary, secondary, logoUrl, storeName }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950">
      {/* Mock header */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2">
          {logoUrl ? (
            <img src={logoUrl} alt="logo" className="h-7 w-7 rounded-lg object-cover" />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black text-white" style={{ background: primary }}>
              {(storeName || "L")[0]}
            </div>
          )}
          <span className="text-sm font-black text-white">{storeName || "LeatherCraft"}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-12 rounded-full bg-zinc-700" />
          <div className="rounded-lg px-3 py-1 text-xs font-semibold text-white" style={{ background: primary }}>Login</div>
        </div>
      </div>
      {/* Mock body */}
      <div className="p-4 space-y-3">
        <div className="rounded-xl p-4" style={{ background: primary + "22" }}>
          <div className="h-2 w-32 rounded-full mb-2" style={{ background: primary }} />
          <div className="h-1.5 w-48 rounded-full bg-zinc-700" />
        </div>
        <div className="flex gap-2">
          <div className="rounded-xl px-4 py-2 text-xs font-bold text-white" style={{ background: primary }}>Add to Cart</div>
          <div className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-300">View</div>
        </div>
        <div className="text-sm font-black" style={{ color: secondary }}>₹2,999</div>
      </div>
    </div>
  );
}

export default function AdminBrandPage() {
  const { logoUrl, primaryColor, secondaryColor, storeName, saving, updateBrand, uploadLogo } = useBrand();
  const [localPrimary, setLocalPrimary] = useState(primaryColor);
  const [localSecondary, setLocalSecondary] = useState(secondaryColor);
  const [localStoreName, setLocalStoreName] = useState(storeName || "LeatherCraft");
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const logoInputRef = useRef();

  async function handleLogoUpload(file) {
    setUploading(true);
    try {
      await uploadLogo(file);
    } finally {
      setUploading(false);
    }
  }

  function applyPreset(preset) {
    setLocalPrimary(preset.primary);
    setLocalSecondary(preset.secondary);
  }

  function handleReset() {
    setLocalPrimary(primaryColor);
    setLocalSecondary(secondaryColor);
    setLocalStoreName(storeName || "LeatherCraft");
  }

  async function handleSave() {
    await updateBrand({
      primaryColor: localPrimary,
      secondaryColor: localSecondary,
      storeName: localStoreName
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white">Brand & Theme</h1>
        <p className="mt-1 text-sm text-zinc-500">Customize your store's logo, name, and color palette. Changes apply site-wide instantly.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr,380px]">
        {/* Left: Settings */}
        <div className="space-y-6">
          {/* Store Name */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
            <h2 className="mb-4 font-bold text-white">Store Name</h2>
            <input
              value={localStoreName}
              onChange={(e) => setLocalStoreName(e.target.value)}
              placeholder="e.g. LeatherCraft"
              className="input-field bg-zinc-800 text-white placeholder-zinc-600"
            />
          </div>

          {/* Logo Upload */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
            <h2 className="mb-4 font-bold text-white">Store Logo</h2>
            <div className="flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-800">
                {logoUrl ? (
                  <img src={logoUrl} alt="logo" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-black text-white" style={{ background: localPrimary }}>
                    {localStoreName[0]}
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  </div>
                )}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-secondary flex items-center gap-2 border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload Logo"}
                </button>
                <p className="mt-1.5 text-xs text-zinc-600">PNG, JPG or SVG. Max 2MB recommended.</p>
              </div>
            </div>
            <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])} />
          </div>

          {/* Color Presets */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
            <h2 className="mb-4 font-bold text-white flex items-center gap-2">
              <Palette className="h-4 w-4 text-zinc-400" /> Color Palette
            </h2>
            <p className="mb-4 text-xs text-zinc-500">Pick a preset or customize manually below.</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {PRESET_COLORS.map((preset) => (
                <div key={preset.label} className="flex flex-col items-center gap-1">
                  <div className="flex gap-1">
                    <ColorSwatch
                      color={preset.primary}
                      label={preset.label}
                      onClick={() => applyPreset(preset)}
                      active={localPrimary === preset.primary && localSecondary === preset.secondary}
                    />
                  </div>
                  <span className="text-[9px] text-zinc-600 max-w-[44px] text-center leading-tight">{preset.label}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-zinc-400">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={localPrimary}
                    onChange={(e) => setLocalPrimary(e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-700 bg-transparent p-1"
                  />
                  <input
                    type="text"
                    value={localPrimary}
                    onChange={(e) => setLocalPrimary(e.target.value)}
                    className="input-field bg-zinc-800 font-mono text-sm text-white"
                    maxLength={7}
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold text-zinc-400">Secondary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={localSecondary}
                    onChange={(e) => setLocalSecondary(e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-700 bg-transparent p-1"
                  />
                  <input
                    type="text"
                    value={localSecondary}
                    onChange={(e) => setLocalSecondary(e.target.value)}
                    className="input-field bg-zinc-800 font-mono text-sm text-white"
                    maxLength={7}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary flex items-center gap-2 border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex flex-1 items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <><Check className="h-4 w-4" /> Saved!</> : "Save Changes"}
            </button>
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
            <Eye className="h-3.5 w-3.5" /> Live Preview
          </p>
          <LivePreview
            primary={localPrimary}
            secondary={localSecondary}
            logoUrl={logoUrl}
            storeName={localStoreName}
          />
          <p className="text-xs text-zinc-600 text-center">Preview updates as you change colors. Click Save to apply site-wide.</p>
        </div>
      </div>
    </section>
  );
}
