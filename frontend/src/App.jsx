import React from 'react'
import Login from './pages/auth/Login'
import { Route, Routes } from 'react-router'
import Register from './pages/auth/Register/Register'
import Home from "./pages/home/Home.jsx"

function App  ()  {
  return (
   <Routes>
    <Route path='/' element={<Register />}/>
    <Route path='/login' element={<Login/>}/>
    <Route path='/home' element={<Home/>}/>
   </Routes>
  )
}

export default App