import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App shell', () => {
  it('opens on Today and switches tabs', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Today')
    fireEvent.click(screen.getByRole('button', { name: 'Body' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Body')
    expect(screen.getByRole('button', { name: 'Body' })).toHaveAttribute('aria-current', 'page')
  })
})
