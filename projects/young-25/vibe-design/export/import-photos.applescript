-- Import matched files together, so Photos creates one Live Photo per pair.
-- Inspect only the named generated album. Skip filenames already in that album.
on run argv
    set exportFolder to item 1 of argv
    set albumTitle to item 2 of argv
    set fileNames to list folder (POSIX file exportFolder) without invisibles
    tell application "Photos"
        set matches to albums whose name is albumTitle
        if (count of matches) is 0 then
            set targetAlbum to make new album named albumTitle
        else
            set targetAlbum to item 1 of matches
        end if
        set existingNames to filename of media items of targetAlbum
    end tell
    set resources to {}
    set pairCount to 0
    repeat with fileName in fileNames
        set fileName to fileName as text
        if fileName ends with ".JPG" then
            set movieName to (text 1 thru -5 of fileName) & ".MOV"
            if fileNames does not contain movieName then error "Missing movie for " & fileName
            set pairCount to pairCount + 1
            if existingNames does not contain fileName then
                set end of resources to POSIX file (exportFolder & "/" & fileName)
                set end of resources to POSIX file (exportFolder & "/" & movieName)
            end if
        end if
    end repeat
    if pairCount is 0 then error "No Live Photo pairs found"
    tell application "Photos"
        with timeout of 120 seconds
            set importedCount to 0
            if (count of resources) > 0 then
                set importedItems to import resources into targetAlbum
                set importedCount to count of importedItems
            end if
            set albumCount to count of media items of targetAlbum
            if albumCount is not pairCount then error "Expected " & pairCount & " Live Photos, found " & albumCount & ". Check pairing or existing album contents."
            return "Imported " & importedCount & "; album contains " & albumCount & " Live Photos: " & albumTitle
        end timeout
    end tell
end run
