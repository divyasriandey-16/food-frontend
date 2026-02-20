import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { FaHome, FaUtensils } from "react-icons/fa";

import FoodMap from "../components/FoodMap";
import LocationPicker from "../components/LocationPicker";
import ChatBox from "../components/ChatBox";

function Dashboard() {
  const [foods, setFoods] = useState([]);
  const [foodName, setFoodName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [location, setLocation] = useState("");

  const [receiverOtp, setReceiverOtp] = useState({});
  const [enteredOtp, setEnteredOtp] = useState({});
  const [foodImageMap, setFoodImageMap] = useState({});

  const [coords, setCoords] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = user?.role;
  const userId = user?.id;

  const socketRef = useRef(null);
  const postFoodRef = useRef(null);
  const marketplaceRef = useRef(null);

  const scrollToSection = (ref) => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  const foodImages = [
    "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg",
    "https://images.pexels.com/photos/376464/pexels-photo-376464.jpeg",
    "https://images.pexels.com/photos/70497/pexels-photo-70497.jpeg",
    "https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg",
  ];

  const categories = ["Veg", "Non-Veg", "Home Cooked", "Restaurant Extra"];

  const getCategory = () =>
    categories[Math.floor(Math.random() * categories.length)];

  const getExpiryTime = () => {
    const now = new Date();
    const expiry = new Date(now.getTime() + 45 * 60000);
    return expiry.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lat2) return "N/A";

    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(2);
  };

  const fetchFoods = async () => {
    const res = await axios.get("http://localhost:5000/api/food");
    setFoods(res.data);

    const imgMap = {};
    res.data.forEach((food) => {
      imgMap[food._id] =
        foodImages[Math.floor(Math.random() * foodImages.length)];
    });
    setFoodImageMap(imgMap);
  };

  useEffect(() => {
    fetchFoods();

    socketRef.current = io("http://localhost:5000");

    navigator.geolocation.getCurrentPosition((position) => {
      setUserLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    });

    return () => socketRef.current.disconnect();
  }, []);

  const postFood = async (e) => {
    e.preventDefault();

    if (!coords) {
      alert("Select location on map");
      return;
    }

    await axios.post("http://localhost:5000/api/food", {
      foodName,
      quantity,
      location,
      latitude: coords.lat,
      longitude: coords.lng,
      postedBy: userId,
    });

    setFoodName("");
    setQuantity("");
    setLocation("");
    setCoords(null);

    fetchFoods();
  };

  const requestFood = async (foodId) => {
    const res = await axios.post(
      `http://localhost:5000/api/food/request/${foodId}`,
      { userId }
    );

    setReceiverOtp({
      ...receiverOtp,
      [foodId]: res.data.otp,
    });

    fetchFoods();
  };

  const collectFood = async (foodId) => {
    try {
      await axios.post(
        `http://localhost:5000/api/food/collect/${foodId}`,
        { otp: enteredOtp[foodId] }
      );

      setEnteredOtp({
        ...enteredOtp,
        [foodId]: "",
      });

      fetchFoods();
    } catch {
      alert("Invalid OTP");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  return (
    <div className="d-flex">
      {/* SIDEBAR */}
      <div style={{ width: "220px", height: "100vh", background: "#f8f9fa", padding: "20px" }}>
        <h4 style={{ color: "#ff4d4d" }}>🍴 SmartShare</h4>

        <p onClick={() => scrollToSection(marketplaceRef)} style={{ cursor: "pointer" }}>
          <FaHome /> Dashboard
        </p>

        <p onClick={() => scrollToSection(postFoodRef)} style={{ cursor: "pointer" }}>
          <FaUtensils /> Post Food
        </p>
      </div>

      {/* MAIN */}
      <div className="container-fluid p-4">
        <div className="d-flex justify-content-between">
          <h2>Welcome, {userRole}</h2>
          <button className="btn btn-danger" onClick={handleLogout}>
            Logout
          </button>
        </div>

        {userRole === "donor" && (
          <div ref={postFoodRef} className="card p-4 shadow mb-4">
            <h4>Post Food</h4>
            <form onSubmit={postFood}>
              <input className="form-control mb-2"
                placeholder="Food name"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
              />

              <input className="form-control mb-2"
                placeholder="Quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />

              <input className="form-control mb-2"
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />

              <LocationPicker setCoords={setCoords} />
              <br />
              <button className="btn btn-primary">Post Food</button>
            </form>
          </div>
        )}

        <h3 ref={marketplaceRef}>Food Marketplace</h3>

        <div className="row">
          {foods.map((food) => (
            <div className="col-md-4 mb-4" key={food._id}>
              <div className="card shadow">
                <div className="card-body">

                  <img
                    src={foodImageMap[food._id]}
                    alt="food"
                    style={{ width: "100%", height: "180px", objectFit: "cover" }}
                  />

                  <h4>{food.foodName}</h4>
                  <p>📍 {food.location}</p>

                  <span className="badge bg-warning">{food.status}</span>

                  {userRole === "receiver" && food.status === "available" && (
                    <button
                      className="btn btn-danger w-100 mt-2"
                      onClick={() => requestFood(food._id)}
                    >
                      Request Food
                    </button>
                  )}

                  {receiverOtp[food._id] && (
                    <div className="alert alert-success mt-2">
                      OTP: <b>{receiverOtp[food._id]}</b>
                    </div>
                  )}

                  {userRole === "donor" && food.status === "requested" && (
                    <>
                      <input
                        className="form-control mt-2"
                        placeholder="Enter OTP"
                        value={enteredOtp[food._id] || ""}
                        onChange={(e) =>
                          setEnteredOtp({
                            ...enteredOtp,
                            [food._id]: e.target.value,
                          })
                        }
                      />
                      <button
                        className="btn btn-success w-100 mt-2"
                        onClick={() => collectFood(food._id)}
                      >
                        Verify & Collect
                      </button>
                    </>
                  )}

                  {/* CHAT BOX INSIDE CARD */}
                  {food.status === "requested" && (
                    <ChatBox
                      socket={socketRef.current}
                      roomId={food._id}
                      userRole={userRole}
                    />
                  )}

                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
