import { useState, useRef, useEffect } from 'react'
import { FiSearch, FiChevronDown, FiX, FiCheck } from 'react-icons/fi'

function SearchableDropdown({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  disabled = false,
  className = '',
  size = 'md',
  variant = 'default',
  renderOption,
  emptyMessage = 'No results found',
  required = false,
  clearable = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const dropdownRef = useRef(null)
  const triggerRef = useRef(null)
  const searchInputRef = useRef(null)

  const selectedOption = options.find(opt => opt.value === value)

  const filteredOptions = options.filter(opt => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      opt.label?.toLowerCase().includes(searchLower) ||
      opt.subtitle?.toLowerCase().includes(searchLower) ||
      opt.searchText?.toLowerCase().includes(searchLower)
    )
  })

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50)
    }
  }, [isOpen])

  useEffect(() => {
    setHighlightedIndex(0)
  }, [search])

  const handleSelect = (option) => {
    if (option.disabled) return
    onChange(option.value)
    setIsOpen(false)
    setSearch('')
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('')
    setSearch('')
  }

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault()
        setIsOpen(true)
      }
      return
    }

    if (e.key === 'Escape') {
      setIsOpen(false)
      setSearch('')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(prev =>
        prev < filteredOptions.length - 1 ? prev + 1 : prev
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const option = filteredOptions[highlightedIndex]
      if (option) handleSelect(option)
    }
  }

  const sizeClasses = {
    sm: 'py-1.5 text-xs',
    md: 'py-2 text-sm',
    lg: 'py-2.5 text-sm',
  }

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={`w-full bg-slate-900 border ${
          isOpen ? 'border-purple-500 ring-1 ring-purple-500' : 'border-slate-600'
        } text-white rounded-lg px-3 ${sizeClasses[size]} text-left flex items-center justify-between transition-all hover:border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span className={`flex-1 truncate ${!selectedOption ? 'text-slate-500' : ''}`}>
          {selectedOption ? (
            <span className="flex items-center gap-2">
              {selectedOption.icon && <span>{selectedOption.icon}</span>}
              <span>{selectedOption.label}</span>
              {selectedOption.subtitle && variant !== 'compact' && (
                <span className="text-slate-500 text-xs">- {selectedOption.subtitle}</span>
              )}
            </span>
          ) : (
            placeholder
          )}
        </span>
        <div className="flex items-center gap-1 ml-2">
          {clearable && selectedOption && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
            >
              <FiX size={12} />
            </button>
          )}
          <FiChevronDown
            className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            size={14}
          />
        </div>
      </button>

      {/* ✅ Dropdown - ALWAYS OPENS DOWNWARD */}
      {isOpen && (
        <div
          className="absolute left-0 right-0 top-full mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-2xl overflow-hidden flex flex-col"
          style={{ zIndex: 9999, maxHeight: '350px' }}
        >
          {/* Search */}
          <div className="p-2 border-b border-slate-700 shrink-0">
            <div className="relative">
              <FiSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={searchPlaceholder}
                className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 rounded-md pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                onClick={(e) => e.stopPropagation()}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
                >
                  <FiX size={12} />
                </button>
              )}
            </div>
            <p className="text-slate-500 text-xs mt-1.5 px-1">
              {filteredOptions.length} of {options.length} {options.length === 1 ? 'option' : 'options'}
            </p>
          </div>

          {/* Options */}
          <div className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 ? (
              <div className="py-8 text-center">
                <FiSearch className="text-slate-600 text-2xl mx-auto mb-1" />
                <p className="text-slate-500 text-xs">{emptyMessage}</p>
              </div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value
                const isHighlighted = index === highlightedIndex

                return (
                  <button
                    key={option.value || index}
                    type="button"
                    onClick={() => handleSelect(option)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    disabled={option.disabled}
                    className={`w-full text-left px-3 py-2 text-sm transition-colors flex items-center gap-2 ${
                      option.disabled
                        ? 'opacity-40 cursor-not-allowed'
                        : isHighlighted
                        ? 'bg-purple-600/20 text-white'
                        : isSelected
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:bg-slate-700/50'
                    }`}
                  >
                    {option.icon && <span className="shrink-0">{option.icon}</span>}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate flex items-center gap-2">
                        {option.label}
                        {option.badge && (
                          <span className={`text-xs px-1.5 py-0.5 rounded-full ${option.badgeColor || 'bg-slate-700 text-slate-300'}`}>
                            {option.badge}
                          </span>
                        )}
                      </p>
                      {option.subtitle && (
                        <p className="text-xs text-slate-500 truncate">{option.subtitle}</p>
                      )}
                    </div>
                    {isSelected && <FiCheck className="text-green-400 shrink-0" size={14} />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default SearchableDropdown