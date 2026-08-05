import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
 import { ToastContainer, toast } from 'react-toastify';

/**
 * Renders the admin product management page.
 * @return {JSX.Element} The product management interface.
 */
function Product() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data } = await API.get("/product/admin/product");
      setProducts(data.product);
    } catch (err) {
      console.log(err);
      toast(err)

    }
  };

  return (
    <>
      <Navbar />

      <div className="p-8 mt-20">

        <div className="flex justify-between items-center mb-6">

          <h1 className="text-3xl font-bold">
            Product Management
          </h1>

          <Link
            to="/admin/create-product"
            className="btn btn-primary"
          >
            + Add Product
          </Link>

        </div>

        <div className="overflow-x-auto rounded-lg shadow">

          <table className="table table-zebra">

            <thead className="bg-base-300">

              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th className="text-center">Actions</th>
              </tr>

            </thead>

            <tbody>

              {products.map((product) => (

                <tr key={product._id}>

                  <td>

                    <img
                      src={product.images?.[0]?.url}
                      alt={product.name}
                      className="w-16 h-16 rounded object-cover"
                    />

                  </td>

                  <td>{product.name}</td>

                  <td>{product.category}</td>

                  <td>₹{product.price}</td>

                  <td>

                    <span
                      className={`badge ${
                        product.stock > 10
                          ? "badge-success"
                          : product.stock > 5
                          ? "badge-warning"
                          : "badge-error"
                      }`}
                    >
                      {product.stock}
                    </span>

                  </td>

                  <td>

                    <div className="flex justify-center gap-2">

                      <Link
                        to={`/admin/products/edit/${product._id}`}
                        className="btn btn-warning btn-sm"
                      >
                        Edit
                      </Link>

                      <Link
                        to={`/admin/products/delete/${product._id}`}
                        className="btn btn-error btn-sm"
                      >
                        Delete
                      </Link>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>

    </>
  );
}

export default Product;