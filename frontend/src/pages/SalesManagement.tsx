import React, { useEffect, useState } from "react";
import { Search, Plus, Download, Trash2 } from "lucide-react";

type StoreType = {
  store_name: string;
  store_code: string;
  status: string;
  active_po: string;
  passive_po: string;
};

const SalesManagement = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const [stores, setStores] = useState<StoreType[]>([
    {
      store_name: "Bangalore Store",
      store_code: "BAL-001",
      status: "Active",
      active_po: "",
      passive_po: "",
    },
    {
      store_name: "Mumbai Store",
      store_code: "MUM-002",
      status: "Active",
      active_po: "",
      passive_po: "",
    },
    {
      store_name: "Delhi Store",
      store_code: "DEL-003",
      status: "Cancel",
      active_po: "",
      passive_po: "",
    },
    {
      store_name: "Chennai Store",
      store_code: "CHN-004",
      status: "Active",
      active_po: "",
      passive_po: "",
    },
  ]);

  const [filteredStores, setFilteredStores] = useState(stores);

  useEffect(() => {
    let result = stores;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();

      result = result.filter(
        (s) =>
          s.store_name.toLowerCase().includes(q) ||
          s.store_code.toLowerCase().includes(q)
      );
    }

    setFilteredStores(result);
  }, [searchQuery, stores]);

  const totalStores = stores.length;
  const activeStores = stores.filter((s) => s.status === "Active").length;
  const cancelStores = stores.filter((s) => s.status === "Cancel").length;

  return (
    <div className="p-6 bg-[#f5f7fb] min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-5xl font-bold text-[#0f172a]">
            Sales Management
          </h1>

          <p className="text-gray-500 mt-2 text-lg">
            Manage stores and additional positions
          </p>
        </div>

        <div className="flex gap-3">
          <button className="bg-white border rounded-lg p-3 shadow-sm hover:bg-gray-100">
            <Download size={18} />
          </button>

          <button className="bg-blue-600 text-white rounded-lg p-3 hover:bg-blue-700">
            <Plus size={18} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border">
          <p className="text-gray-500 mb-2">Total Stores</p>

          <div className="flex items-center justify-between">
            <h2 className="text-4xl font-bold">{totalStores}</h2>

            <div className="text-blue-500 text-3xl">🏢</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border">
          <p className="text-gray-500 mb-2">Active Stores</p>

          <div className="flex items-center justify-between">
            <h2 className="text-4xl font-bold text-green-600">
              {activeStores}
            </h2>

            <div className="text-green-500 text-3xl">🏬</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border">
          <p className="text-gray-500 mb-2">Cancel Stores</p>

          <div className="flex items-center justify-between">
            <h2 className="text-4xl font-bold text-red-500">
              {cancelStores}
            </h2>

            <div className="text-red-500 text-3xl">🏪</div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border p-6">
        {/* Search */}
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="relative w-full">
            <Search
              className="absolute left-3 top-3 text-gray-400"
              size={18}
            />

            <input
              type="text"
              placeholder="Search by store name or code..."
              className="w-full border rounded-xl py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button className="bg-green-500 text-white px-5 py-3 rounded-xl flex items-center gap-2 hover:bg-green-600 whitespace-nowrap">
            <Plus size={18} />
            Add Column
          </button>
        </div>

        {/* Table */}
        <div className="overflow-auto">
          <table className="w-full border-separate border-spacing-y-4">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="pb-2">Store Name</th>
                <th className="pb-2">Store Code</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Active PO</th>
                <th className="pb-2 text-center">
                  <Trash2 className="text-red-500" size={16} />
                </th>
                <th className="pb-2">Passive PO</th>
                <th className="pb-2 text-center">
                  <Trash2 className="text-red-500" size={16} />
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredStores.map((store, index) => (
                <tr
                  key={index}
                  className="bg-[#fafafa] rounded-xl shadow-sm"
                >
                  <td className="py-4 px-3 font-medium">
                    {store.store_name}
                  </td>

                  <td className="py-4 px-3 text-gray-600">
                    {store.store_code}
                  </td>

                  <td className="py-4 px-3">
                    <span
                      className={`px-4 py-1 rounded-full text-sm font-medium ${
                        store.status === "Active"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {store.status}
                    </span>
                  </td>

                  <td className="py-4 px-3">
                    <input
                      type="text"
                      placeholder="Type value..."
                      className="border rounded-lg px-3 py-2 w-full outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <p className="text-xs text-gray-400 mt-1">
                      Allowed: text, number
                    </p>
                  </td>

                  <td className="text-center text-gray-300">—</td>

                  <td className="py-4 px-3 text-gray-300">—</td>

                  <td className="text-center text-gray-300">—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SalesManagement;     

       
     
               
           

