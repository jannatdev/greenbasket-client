import { Navbar } from '@/components/layout/navbar';
import { AuthProvider } from '@/contexts/auth-context';

import { CartProvider } from '@/contexts/cart-context';
import React from 'react';

const rootLayout = ({children}:{children:React.ReactNode}) => {
   
    return (
        <div>
        <AuthProvider>
             <CartProvider>
           <Navbar />
           {children} 
           </CartProvider>

        </AuthProvider>

        </div>
    );
};

export default rootLayout;