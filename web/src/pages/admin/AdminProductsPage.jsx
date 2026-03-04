import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useEffect, useRef, useState } from "react";
import { Plus, Pencil, Trash2, X, Upload, Loader2, ImageIcon } from "lucide-react";
import { db, storage } from "../../lib/firebase";
import { formatCurrency } from "../../lib/money";
import BrandLoader from "../../components/BrandLoader";

const CATEGORIES = ["bag", "belt", "wallet", "accessory"];
const EMPTY_FORM = { name: "", price: "", description: "", category: "bag", stock: "", currency: "inr" };

function ImageUploader({ imageUrl, onUpload, uploading }) {
  const inputRef = useRef();
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-zinc-400">Product Image</label>
      <div
        onClick={() => inputRef.current?.click()}
        className="relative flex h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-800/50 transition hover:border-zinc-500"
      >
        {imageUrl ? (
          <img src={imageUrl} alt="preview" className="h-full w-full rounded-2xl object-cover" />
        ) : (
          <>
            <ImageIcon className="h-8 w-8 text-zinc-600" />
            <p className="text-xs text-zinc-500">Click to upload image</p>
          </>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-zinc-900/70">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
      />
    </div>
  );
}

function ProductModal({ product, onClose }) {
  const [form, setForm] = useState(product ? {
    name: product.name || "",
    price: String(product.price || ""),
    description: product.description || "",
    category: product.category || "bag",
    stock: String(product.stock || ""),
    currency: product.currency || "inr"
  } : EMPTY_FORM);
  const [imageUrl, setImageUrl] = useState(product?.images?.[0] || "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleImageUpload(file) {
    setUploading(true);
    try {
      const id = product?.id || crypto.randomUUID();
      const storageRef = ref(storage, `products/${id}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setImageUrl(url);
    } catch (e) {
      setError("Image upload failed: " + e.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (!form.name || !form.price) { setError("Name and price are required."); return; }
    setSaving(true);
    setError("");
    const data = {
      name: form.name.trim(),
      price: Number(form.price),
      description: form.description.trim(),
      category: form.category,
      stock: Number(form.stock) || 0,
      currency: form.currency,
      images: imageUrl ? [imageUrl] : [],
      updatedAt: serverTimestamp()
    };
    try {
      if (product?.id) {
        await updateDoc(doc(db, "products", product.id), data);
      } else {
        await addDoc(collection(db, "products"), { ...data, createdAt: serverTimestamp() });
      }
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black text-white">{product ? "Edit Product" : "New Product"}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <ImageUploader imageUrl={imageUrl} onUpload={handleImageUpload} uploading={uploading} />

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Product Name *</label>
              <input value={form.name} onChange={set("name")} placeholder="e.g. Classic Leather Bag" className="input-field bg-zinc-800 text-white placeholder-zinc-600" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Price (₹) *</label>
              <input type="number" value={form.price} onChange={set("price")} placeholder="2999" className="input-field bg-zinc-800 text-white placeholder-zinc-600" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Stock</label>
              <input type="number" value={form.stock} onChange={set("stock")} placeholder="50" className="input-field bg-zinc-800 text-white placeholder-zinc-600" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Category</label>
              <select value={form.category} onChange={set("category")} className="input-field bg-zinc-800 text-white">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Currency</label>
              <select value={form.currency} onChange={set("currency")} className="input-field bg-zinc-800 text-white">
                <option value="inr">INR (₹)</option>
                <option value="usd">USD ($)</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-zinc-400">Description</label>
              <textarea value={form.description} onChange={set("description")} rows={3} placeholder="Describe this product..." className="input-field resize-none bg-zinc-800 text-white placeholder-zinc-600" />
            </div>
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1 border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700">Cancel</button>
            <button onClick={handleSave} disabled={saving || uploading} className="btn-primary flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : product ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | "new" | product-object
  const [deleting, setDeleting] = useState("");

  useEffect(() => {
    // Initial fetch to prevent UI blocking
    import("firebase/firestore").then(({ getDocs, collection }) => {
      getDocs(collection(db, "products"))
        .then(snap => {
          setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          setLoading(false);
        })
        .catch(console.error);
    });

    // Real-time listener for ongoing updates
    const unsub = onSnapshot(collection(db, "products"), (snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (error) => {
       console.error("Products snapshot error:", error);
       setLoading(false);
    });
    
    return unsub;
  }, []);

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setDeleting(product.id);
    await deleteDoc(doc(db, "products", product.id));
    setDeleting("");
  }

  if (loading) return <BrandLoader label="Loading products..." fullPage />;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white">Products</h1>
          <p className="mt-1 text-sm text-zinc-500">{products.length} product{products.length !== 1 ? "s" : ""} in catalog</p>
        </div>
        <button onClick={() => setModal("new")} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Grid */}
      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-zinc-700 py-20 text-center">
          <ImageIcon className="h-12 w-12 text-zinc-700" />
          <p className="text-sm text-zinc-500">No products yet. Click "Add Product" to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <div key={product.id} className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70">
              <div className="relative h-48 overflow-hidden bg-zinc-800">
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <ImageIcon className="h-10 w-10 text-zinc-700" />
                  </div>
                )}
                <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => setModal(product)}
                    className="rounded-lg bg-zinc-900/90 p-2 text-zinc-300 backdrop-blur hover:bg-zinc-800 hover:text-white"
                  ><Pencil className="h-3.5 w-3.5" /></button>
                  <button
                    onClick={() => handleDelete(product)}
                    disabled={deleting === product.id}
                    className="rounded-lg bg-red-900/90 p-2 text-red-300 backdrop-blur hover:bg-red-800 hover:text-white"
                  >{deleting === product.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}</button>
                </div>
              </div>
              <div className="p-4 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">{product.category}</p>
                <h3 className="font-bold text-white leading-tight">{product.name}</h3>
                <p className="text-lg font-black" style={{ color: "var(--color-primary)" }}>
                  {formatCurrency(product.price, product.currency || "inr")}
                </p>
                {product.stock !== undefined && (
                  <p className="text-xs text-zinc-600">Stock: {product.stock}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <ProductModal
          product={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
        />
      )}
    </section>
  );
}
