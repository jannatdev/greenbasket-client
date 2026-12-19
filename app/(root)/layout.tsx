import { Navbar } from '@/components/layout/navbar';
import React from 'react';

/**
 * Public storefront shell (navbar + page).
 *
 * Auth and cart providers live in the root layout (app/layout.tsx) so
 * every route - storefront, dashboard, checkout and the payment result
 * pages - shares one session and one cart.
 */
const rootLayout = ({children}:{children:React.ReactNode}) => {
    return (
        <div>
           <Navbar />
           {children}
        </div>
    );
};

export default rootLayout;
