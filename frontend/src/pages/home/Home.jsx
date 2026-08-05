import React, { useEffect, useState } from "react";
import API from "../../api/axios.js";
import Card from "../../components/Card/Card.jsx";
import Navbar from "../../components/navbar/Navbar.jsx";

/**
 * Renders the home page product list.
 * @returns {JSX.Element} The home page content.
 */
function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data } = await API.get(
          `/product/product?search=${search}`
        );

        setProducts(data.product || []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchProducts();
  }, [search]);

  return (
    <>
      {/* Pass search function to Navbar */}
      <Navbar onSearch={setSearch} />

      <div className="pt-20 px-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.length > 0 ? (
            products.map((product) => (
              <Card
                key={product._id}
                product={product}
              />
            ))
          ) : (
            <div className="col-span-full text-center text-gray-500 text-xl">
              No products found.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Home;