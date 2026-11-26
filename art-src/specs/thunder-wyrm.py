MONSTER = 'thunder-wyrm'
BACKGROUND = dict(ref=(246, 246, 247), tol=38, large=400)
# Component 1 is the assembled coil; the sheet has no neck or coil pieces, so the body is cut from it in overlapping bands.
PARTS = {
    'head': ['2'], 'crown': ['3'], 'horn_l': ['4'], 'horn_r': ['5'],
    'fin_head_l': ['6'], 'fin_head_r': ['9'], 'fin_back_1': ['7'], 'fin_back_2': ['8'],
    'neck': ['1@0,118,128,292', '1@128,226,335,292'], 'body_1': ['1@0,280,335,364'], 'body_2': ['1@0,352,335,436'], 'body_3': ['1@0,424,335,505'],
    'tail': ['15@348,451,504,503'],
}
