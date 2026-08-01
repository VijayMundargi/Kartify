import React from 'react'
import Login from './pages/auth/Login'
import { Route, Routes } from 'react-router'
import Register from './pages/auth/Register/Register'

function App  ()  {
  return (
   <Routes>
    <Route path='/' element={<Register />}/>
    <Route path='/login' element={<Login/>}/>
   </Routes>
  )
}

export default App