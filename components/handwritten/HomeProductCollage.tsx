import React from 'react';
import { Link } from 'react-router-dom';
import { projectPath } from '../../src/data/portfolioNavigation';
import type { HandwrittenHomeContent } from '../../src/data/handwrittenHome';
import { homeProductCastId } from '../../src/data/handwrittenHome';
import type { HandCharacterCast } from '../../src/data/handwrittenCharacters';
import { toJsDelivr } from '../../src/utils/cdn';
import { HandCollageFigures } from './HandCollageArt';
import { HandDrawnMotion } from './HandDrawnMotion';
import '../../src/styles/home-story-widgets.css';

function ProductSparkles() {
  return <svg className="hand-home-product-sparkles" viewBox="0 0 110 74" fill="none" stroke="#66695c" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path className="hand-product-spark" d="M16 50 C17 55 18 57 23 58 C18 59 17 61 16 66 C15 61 13 59 9 58 C13 57 15 55 16 50Z" />
    <path className="hand-product-spark" d="M51 23 C52 30 55 34 62 35 C55 37 52 40 50 47 C49 40 46 37 39 36 C46 34 49 30 51 23Z" fill="#efe2a5" />
    <path className="hand-product-spark" d="M87 6 C88 10 89 12 94 13 C89 14 88 16 87 20 C86 16 84 14 80 13 C84 12 86 10 87 6Z" />
  </svg>;
}

export function HomeProductCollage({ products, cast, label }: {
  products: HandwrittenHomeContent['products']; cast: HandCharacterCast; label: string;
}) {
  return <div className="hand-home-products hand-home-collage" role="group" aria-label={label}>
    {products.map(product => <figure key={product.id} className="hand-home-collage-piece" data-product={product.id}>
      <Link className="hand-home-product-scene" to={projectPath({ id: product.projectId })} aria-label={product.media.alt}>
        <div className="hand-home-product-art">
          <img className="hand-home-product-photo" src={toJsDelivr(product.media.src)} alt={product.media.alt} loading="lazy" decoding="async" />
          <HandDrawnMotion className="hand-home-product-edge" name={`product-${product.id}`} />
        </div>
        {product.id === 'little-ice' && <ProductSparkles />}
        <HandCollageFigures castId={homeProductCastId(product.id)} figures={product.figures} cast={cast} />
      </Link>
    </figure>)}
  </div>;
}
