"use client";

import { useEffect, useState } from "react";
import { Plus, LayoutGrid, Package, Search, CheckCircle2, ListPlus, Loader2 } from "lucide-react";
import {
  DndContext,
  closestCenter,
} from "@dnd-kit/core";
import { Trash2 } from "lucide-react";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import { GripVertical } from "lucide-react";
import BrandSelect from "@/app/components/brand/BrandSelect";
import { authFetch } from "@/lib/http";
import { useAuth } from "@/hooks/useAuth";
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

type Section = {
  id: number;
  title: string;
  products: Product[];
};

type Product = {
  id: number;
  name: string;
  price?: number;
  image?: string;
};
function SortableSection({
  section,
  selectedSection,
  setSelectedSection,
  isAdmin,
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`px-4 py-3 rounded-xl border transition-all flex justify-between items-center cursor-pointer ${selectedSection === section.id
        ? "bg-blue-50 border-blue-200 text-blue-700"
        : "bg-white border-slate-100"
        }`}
      onClick={() => setSelectedSection(section.id)}
    >
      <div className="flex items-center gap-2">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab"
        >
          <GripVertical size={16} />
        </div>

        <span className="font-semibold">
          {section.title}
        </span>
      </div>

      <div className="flex items-center gap-2">

        {selectedSection === section.id && (
          <CheckCircle2 size={16} />
        )}

        {isAdmin && (
          <button
            onClick={async (e) => {
              e.stopPropagation();

              if (!confirm("Delete section?"))
                return;

              await authFetch(
                `${BASE_URL}/home/sections/delete/${section.id}/`,
                {
                  method: "DELETE",
                }
              );

              window.location.reload();
            }}
            className="text-red-500 hover:text-red-700"
          >
            <Trash2 size={16} />
          </button>
        )}

      </div>
    </div>
  );
}
export default function OfferSectionPage() {
  const { isAdmin } = useAuth();
  const [title, setTitle] = useState("");
  const [order, setOrder] = useState(1);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [brandId, setBrandId] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  useEffect(() => {
    if (selectedSection) {
      const section = sections.find(s => s.id === selectedSection);
      if (section && section.products) {
        // Pre-fill the checkboxes with existing product IDs
        setSelectedProducts(section.products.map((p: any) => p.id));
      }
    }
  }, [selectedSection, sections]);
  const handleDragEnd = async (event: any) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex(
      (s) => s.id === active.id
    );

    const newIndex = sections.findIndex(
      (s) => s.id === over.id
    );

    const newSections = arrayMove(
      sections,
      oldIndex,
      newIndex
    );

    setSections(newSections);

    try {
      await authFetch(
        `${BASE_URL}/home/sections/reorder/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sections: newSections.map(
              (section, index) => ({
                id: section.id,
                order: index + 1,
              })
            ),
          }),
        }
      );
    } catch (err) {
      console.error(err);
    }
  };
  const updateSectionContent = async () => {
    if (!selectedSection) return;

    setLoading(true);
    try {
      const res = await authFetch(`${BASE_URL}/home/sections/update/${selectedSection}/`, {
        method: "PATCH", // Use PATCH for updates
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_ids: selectedProducts,
        }),
      });

      if (res.ok) {
        alert("Section updated successfully!");
        await fetchSections(); // Refresh the list to get new product states
      } else {
        const text = await res.text(); // Get raw text if JSON fails
        console.error("Server error:", text);
      }
    } catch (err) {
      console.error("Update Error:", err);
    } finally {
      setLoading(false);
    }
  };
  // --- FETCHERS ---
  const fetchSections = async () => {
    try {
      const res = await authFetch(
        `${BASE_URL}/home/all/?include_inactive=true`
      );
      if (!res.ok) {
        console.error("Error fetching sections:", res.status);
        return;
      }
      const data = await res.json();
      setSections(data);
    } catch (err) {
      console.error("Error fetching sections:", err);
    }
  };
  const fetchProducts = async () => {
    try {
      const res = await authFetch(`${BASE_URL}/product/`);

      if (!res.ok) return;

      const data = await res.json();

      setProducts(data.results || data.response || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedSection) {
      fetchProducts();
    }
  }, [selectedSection]);
  // --- LIVE SEARCH ---
  useEffect(() => {
    const hasText = searchTerm.trim().length >= 2;

    if (searchTerm.trim() === "" && !brandId) {
      fetchProducts();
      return;
    }
    // Text present but too short and no brand filter -> wait for more input
    if (!hasText && !brandId) return;

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const params = new URLSearchParams();
        if (hasText) params.set("q", searchTerm.trim());
        if (brandId) params.set("brand", brandId);

        const res = await authFetch(`${BASE_URL}/product/search/live/?${params.toString()}`);
        if (!res.ok) {
          console.error("Error fetching search results:", res.status);
          return;
        }
        const data = await res.json();
        setProducts(data);
      } catch (error) {
        console.error("Search failed:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, brandId]);

  useEffect(() => {
    fetchSections();
  }, []);

  // --- ACTIONS ---

  const createSection = async () => {
    if (!title) return;
    setLoading(true);
    try {
      await authFetch(`${BASE_URL}/home/sections/create/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, order }),
      });
      setTitle("");
      setOrder(sections.length + 2);
      await fetchSections();
    } catch (err) {
      console.error("Error creating section:", err);
    } finally {
      setLoading(false);
    }
  };


  const addProducts = async () => {
    if (!selectedSection || selectedProducts.length === 0) {
      alert("Please select a section and at least one product.");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch(`${BASE_URL}/home/sections/add-products/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section_id: selectedSection,
          product_ids: selectedProducts, // Sending array of IDs
        }),
      });

      if (res.ok) {
        setSelectedProducts([]);
        alert("Products successfully added to section!");
      } else {
        const errData = await res.json();
        alert(`Error: ${errData.message || "Failed to add products"}`);
      }
    } catch (err) {
      console.error("Update Error:", err);
      alert("Network error while updating section.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-[#f8f9fa] min-h-screen">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Homepage Offer Sections</h1>
        <p className="text-sm text-gray-500">Manage rows for the Yessare storefront.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* LEFT COLUMN */}
        <div className="lg:col-span-4 space-y-6">
          {!isAdmin && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">
              You have read-only (Viewer) access. Editing is disabled.
            </div>
          )}
          {isAdmin && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Plus size={20} className="text-blue-600" /> New Section
            </h2>
            <div className="space-y-4">
              <input
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Title (e.g., Best Sellers)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                type="number"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
              />
              <button
                onClick={createSection}
                disabled={loading || !title}
                className="w-full bg-[#005bae] text-white font-bold py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? "Creating..." : "Create Section"}
              </button>
            </div>
          </div>
          )}

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <LayoutGrid size={20} className="text-blue-600" /> Existing Sections
            </h2>
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sections.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {sections.map((section) => (
                    <SortableSection
                      key={section.id}
                      section={section}
                      selectedSection={selectedSection}
                      setSelectedSection={
                        setSelectedSection
                      }
                      isAdmin={isAdmin}
                    />

                  ))}

                </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-8">
          {selectedSection ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
              <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Add Products</h2>
                  <p className="text-sm text-slate-500">Search Yessare inventory for this section.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <div className="w-full sm:w-48">
                    <BrandSelect value={brandId} onChange={setBrandId} />
                  </div>
                  <div className="relative">
                    {isSearching ? (
                      <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500 animate-spin" size={18} />
                    ) : (
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    )}
                    <input
                      className="pl-10 pr-4 py-2 border rounded-full text-sm w-full md:w-64 focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="Live search tools..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 max-h-[500px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.length > 0 ? products.map((p) => {
                  const isChecked = selectedProducts.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isChecked ? "bg-blue-50 border-blue-200" : "hover:bg-slate-50 border-slate-100"
                        }`}
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-blue-600 rounded"
                        checked={isChecked}
                        disabled={!isAdmin}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProducts([...selectedProducts, p.id]);
                          } else {
                            setSelectedProducts(selectedProducts.filter((id) => id !== p.id));
                          }
                        }}
                      />
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-800">{p.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono tracking-tighter">SKU: {p.id}</span>
                      </div>
                    </label>
                  );
                }) : (
                  <div className="col-span-full py-10 text-center text-slate-400 italic">
                    No products found.
                  </div>
                )}
              </div>

              {isAdmin && (
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-slate-600">
                    {selectedProducts.length} items selected
                  </span>
                  {(() => {
                    const visibleIds = products.map((p) => p.id);
                    const allSelected =
                      visibleIds.length > 0 &&
                      visibleIds.every((id) => selectedProducts.includes(id));
                    return (
                      <button
                        type="button"
                        disabled={visibleIds.length === 0}
                        onClick={() => {
                          if (allSelected) {
                            const visible = new Set(visibleIds);
                            setSelectedProducts((prev) =>
                              prev.filter((id) => !visible.has(id))
                            );
                          } else {
                            setSelectedProducts((prev) =>
                              Array.from(new Set([...prev, ...visibleIds]))
                            );
                          }
                        }}
                        className="text-sm font-semibold text-blue-600 hover:underline disabled:opacity-40 disabled:no-underline"
                      >
                        {allSelected ? "Clear results" : "Select all results"}
                      </button>
                    );
                  })()}
                </div>
                <button
                  onClick={updateSectionContent}
                  disabled={loading || selectedProducts.length === 0}
                  className="flex items-center gap-2 bg-[#005bae] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition-all active:scale-95"
                >
                  <ListPlus size={18} />
                  {loading ? "Updating..." : "Update Section Content"}
                </button>
              </div>
              )}
            </div>
          ) : (
            <div className="h-full min-h-[450px] bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-center p-12">
              <Package className="text-slate-300 mb-4" size={48} />
              <h3 className="text-xl font-bold text-slate-900">No Section Selected</h3>
              <p className="text-slate-500 mt-2 max-w-xs">Select a storefront section from the left sidebar to add products.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}