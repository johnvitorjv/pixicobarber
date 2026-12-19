import {useLocation,useNavigate} from 'react-router-dom'
import DashboardPage from './DashboardPage'
import BookingDialog from '../components/BookingDialog'

export default function BookingPage(){
 const navigate=useNavigate(), {state}=useLocation()
 return <><DashboardPage/><BookingDialog initial={state?.service} onClose={()=>navigate('/painel',{replace:true})}/></>
}
